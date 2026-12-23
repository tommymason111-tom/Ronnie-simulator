// PRETEND NETWORKS for multiplayer tests (SIMULATED conditions, never a real phone network). One Link per player's
// connection, both ways, changeable while the game runs:
//   latency   rtt (ms, the round trip this link adds; half each way) and jit (ms, extra random delay each message)
//   loss      loss (% of TCP segments lost). A WebSocket runs over TCP, so nothing is ever really lost: a lost segment
//             is sent again, and its message AND every message behind it arrive late (head-of-line blocking). Modelled
//             as: the first loss costs a tail-loss probe, max(2 x RTT, 20ms); the same segment lost again waits out the
//             retransmission timer, 200ms doubling (Linux's minimum RTO). Honest about what loss does to a WebSocket
//   bandwidth up / down (kbit/s, 0 = unlimited): each message takes its bytes (plus ~60 bytes of TCP/IP and WebSocket
//             framing per 1448-byte segment) of link time; what's sent faster queues up behind it (bufferbloat)
//   stalls    stall (ms) every stallEvery (ms, randomised): nothing gets through, then it all arrives at once (a 4G
//             handover, a lift)
//   outages   outage(ms): nothing gets through for that long; TCP's retransmission timer backs off (200ms, 400, 800...),
//             so delivery resumes at the first retry after it ends, not the moment it ends. A new connection started
//             during an outage hangs until the network's back (its SYN is resent after 1s, 2s, 4s...)
//   cuts      cut(): the line breaks (Wi-Fi to 4G: a new address). The player's side closes; the room either hears
//             (server: 'close') or never does (server: 'silent': a half-open ghost the room still thinks is there)
// Stats per direction: messages, payload bytes, wire bytes, and how late each message really was (median, p95, worst).
export const PROFILES = {
  // (representative figures, not measurements of any real provider)
  lan:       { rtt: 2, jit: 1, loss: 0, up: 0, down: 0 },
  fibre:     { rtt: 12, jit: 2, loss: 0, up: 50000, down: 150000 },
  cable:     { rtt: 25, jit: 5, loss: 0, up: 10000, down: 60000 },
  dsl:       { rtt: 45, jit: 8, loss: 0.1, up: 900, down: 9000 },      // standard / slower home broadband
  wifi:      { rtt: 30, jit: 12, loss: 0.2, up: 12000, down: 40000 },     // home Wi-Fi on decent broadband
  wifiweak:  { rtt: 60, jit: 60, loss: 2, up: 1500, down: 3000 },        // far from the router
  wificrowd: { rtt: 90, jit: 120, loss: 3, up: 800, down: 2500 },        // congested Wi-Fi (everyone streaming)
  publicwifi:{ rtt: 70, jit: 50, loss: 1, up: 1000, down: 4000 },
  hotspot:   { rtt: 70, jit: 40, loss: 0.5, up: 3000, down: 8000 },      // a phone's hotspot on 4G
  g4:        { rtt: 60, jit: 30, loss: 0.5, up: 3000, down: 12000, stall: 500, stallEvery: 20000 },
  g4weak:    { rtt: 130, jit: 90, loss: 2, up: 400, down: 1500, stall: 1200, stallEvery: 12000 },
  g5:        { rtt: 25, jit: 10, loss: 0.1, up: 20000, down: 100000 },
  unstable:  { rtt: 80, jit: 150, loss: 5, up: 1000, down: 3000, stall: 2000, stallEvery: 8000 },
};
const SEG = 1448, OVERHEAD = 60;
const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

class Dir {
  constructor(link, name) { this.link = link; this.name = name; this.free = 0; this.lastAt = 0; this.n = 0; this.bytes = 0; this.wire = 0; this.lates = []; this.maxQ = 0; this.q = []; this.qT = null; }
  // when a message of b bytes sent now arrives, and call f then (in order, like TCP)
  send(b, f) {
    const L = this.link, P = L.p, now = Date.now(), segs = Math.max(1, Math.ceil(b / SEG)), wire = b + segs * OVERHEAD;
    this.n++; this.bytes += b; this.wire += wire;
    if (!L.active()) { if (this.q.length) this.q.push([0, f]); else f(); return; }
    const rate = this.name === 'up' ? P.up : P.down;      // kbit/s = bits per ms
    const start = Math.max(now, this.free), tx = rate ? wire * 8 / rate : 0; this.free = start + tx;
    if (start - now > this.maxQ) this.maxQ = start - now;
    let at = this.free + P.rtt / 2 + Math.random() * P.jit;
    // loss: the worst segment of this message decides how late it is
    if (P.loss > 0) { let worst = 0; const p = P.loss / 100;
      for (let s = 0; s < segs; s++) { let k = 0; while (k < 6 && Math.random() < p) k++; if (k > worst) worst = k; }
      if (worst) { let extra = Math.max(2 * P.rtt, 20), rto = Math.max(200, P.rtt * 2); for (let k = 1; k < worst; k++) { extra += rto; rto *= 2; } at += extra; } }
    at = L.afterOutage(at);
    at = Math.max(at, this.lastAt); this.lastAt = at;
    this.lates.push(at - now); if (this.lates.length > 20000) this.lates.splice(0, 10000);
    // (one queue a direction, let out in order. A timer each let them overtake: two due in the same millisecond on timers
    // of different lengths fire either way round, and one due now went straight past those still waiting. Poses arrived
    // out of order (drawn as jumps) and the room's news in a different order on different phones, which TCP never does)
    if (!this.q.length && at - now <= 0) { f(); return; }
    this.q.push([at, f]); if (this.q.length === 1) this.pump();
  }
  pump() { clearTimeout(this.qT); this.qT = null; if (!this.q.length) return; const d = this.q[0][0] - Date.now(); if (d <= 0) this.flush(); else this.qT = setTimeout(() => this.flush(), Math.ceil(d)); }
  flush() { const now = Date.now(); while (this.q.length && this.q[0][0] <= now) { const [, f] = this.q.shift(); try { f(); } catch (e) { console.warn('netem', e); } } this.pump(); }
  stats() { return { n: this.n, bytes: this.bytes, wire: this.wire, p50: Math.round(pct(this.lates, 0.5)), p95: Math.round(pct(this.lates, 0.95)), max: Math.round(Math.max(0, ...this.lates.slice(-20000))), maxQueue: Math.round(this.maxQ) }; }
}

export class Link {
  constructor(key, profile = 'lan') { this.key = key; this.outages = []; this.up = new Dir(this, 'up'); this.down = new Dir(this, 'down'); this.cuts = 0; this.set(profile); }
  set(profile) {
    const p = typeof profile === 'string' ? PROFILES[profile] : profile; if (!p) throw new Error('no such network ' + profile);
    this.p = { rtt: 0, jit: 0, loss: 0, up: 0, down: 0, stall: 0, stallEvery: 15000, ...p }; this.name = typeof profile === 'string' ? profile : 'custom';
    this.nextStall = Date.now() + this.p.stallEvery * (0.3 + 0.7 * Math.random()); return this;
  }
  active() { const p = this.p; return !!(p.rtt || p.jit || p.loss || p.up || p.down || p.stall || this.outages.length); }
  // nothing gets through for ms (starting now): TCP backs off, so it resumes at the first retry after the end
  outage(ms, from = Date.now()) { this.outages.push([from, from + ms]); return this; }
  afterOutage(at) {
    const now = Date.now(), p = this.p;
    if (p.stall && now > this.nextStall) { const d = p.stall * (0.4 + 0.6 * Math.random()); this.outages.push([now, now + d]); this.nextStall = now + d + p.stallEvery * (0.5 + Math.random()); }
    this.outages = this.outages.filter(([, b]) => b > now - 120000);
    for (const [a, b] of this.outages) if (at >= a && at < b) { let rto = Math.max(200, p.rtt * 2), t = a + rto; while (t < b) { rto = Math.min(rto * 2, 60000); t += rto; } at = Math.max(at, t); }
    return at;
  }
  // a new connection now: how long until it gets through (0 if the network's up). SYN retries at 1, 3, 7, 15, 31s...
  connectDelay(now = Date.now()) {
    const o = this.outages.find(([a, b]) => now >= a && now < b); if (!o) return 0;
    let t = now + 1000, step = 1000; while (t < o[1]) { step *= 2; t += step; } return t - now;
  }
  stats() { return { key: this.key, net: this.name, cuts: this.cuts, up: this.up.stats(), down: this.down.stats() }; }
}

// every player's link, by key (the relay URL a test gives a player is .../lab/<key>)
export class Links {
  constructor() { this.m = new Map(); this.socks = new Map(); }
  get(key) { let l = this.m.get(key); if (!l) { l = new Link(key); this.m.set(key, l); } return l; }
  set(key, profile) { return this.get(key).set(profile); }
  outage(key, ms) { return this.get(key).outage(ms); }
  // the line breaks: the player's end closes now (a 1006 to the game); the room hears of it, or never does ('silent')
  // 'hang': neither end's told (a phone's signal gone, its line dead when it's back): nothing gets through either way, still open
  cut(key, { server = 'close' } = {}) { const l = this.get(key); l.cuts++; for (const s of this.socks.get(key) || []) s.cut(server); this.socks.set(key, []); }
  track(key, s) { const a = this.socks.get(key) || []; a.push(s); this.socks.set(key, a.filter(x => !x.dead)); }
  stats() { return [...this.m.values()].map(l => l.stats()); }
}
