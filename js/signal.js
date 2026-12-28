// SIGNAL BARS: four little bars by each person's name in a room's lists (the owner, 2026-12-28: "see whose 4G is
// dropping, so everyone knows who's lagging and who's just bad"). Each player's own game marks itself, from its round
// trip (net.js ping/pong, every 2 s), the answers that came late or not at all, and gaps in what's arriving. It tells the
// others only when its number of bars changes, at most every 3 s: `sg` on a pose that's going out anyway, else a message
// of its own, {t:'sg',b:3}. A player sending nothing else (the lobby) says {t:'sg'} every 3 s, so silence means something.
//   On everybody else's screen: what they said; 1 bar once nothing's come from them for 4.5 s; crossed out after 7 s.
//   Somebody who's never said (a bot, a fake player, an older version of the game): no bars at all.
// No imports: tests/signal.test.mjs runs it in Node. net.js drives it; the lists use window.RSSig.
export const WEAK_MS = 4500, GONE_MS = 7000, BEAT_MS = 2400, SAY_MS = 3000;
const LATE_MS = 600, HOLD_MS = 60000;
export const delayBars = (rtt) => (rtt <= 130 ? 4 : rtt <= 220 ? 3 : rtt <= 400 ? 2 : 1);

// this player's own bars
export class Meter {
  constructor() { this.reset(); }
  reset() { this.bars = null; this.out = []; this.hist = []; this.worse = 0; this.better = 0; this.sent = null; this.saidAt = -1e9; }
  ping(c) { this.out.push({ c, bad: false }); if (this.out.length > 20) this.out.shift(); }
  pong(c, now) {
    const i = this.out.findIndex(p => p.c === c); if (i < 0) return;
    const p = this.out.splice(i, 1)[0]; if (!p.bad) this.note(now - c > LATE_MS);
  }
  note(bad) { this.hist.push(bad ? 1 : 0); if (this.hist.length > 10) this.hist.shift(); }
  forget() { this.out = []; }      // (this page was held up, or is loading a level: nothing to do with the line)
  // once a second. quiet: how long since anything at all arrived. Down a step after two looks in a row, up after four
  judge(now, rtt, quiet) {
    for (const p of this.out) if (!p.bad && now - p.c > 1500) { p.bad = true; this.note(true); }
    if (!rtt) return this.bars;
    const lost = this.hist.reduce((a, b) => a + b, 0);
    const raw = Math.min(delayBars(rtt), lost >= 5 ? 1 : lost >= 3 ? 2 : lost >= 1 ? 3 : 4, quiet > WEAK_MS ? 1 : 4);
    if (this.bars === null) this.bars = raw;
    else if (raw < this.bars) { this.better = 0; if (++this.worse >= 2) { this.bars = raw; this.worse = 0; } }
    else if (raw > this.bars) { this.worse = 0; if (++this.better >= 4) { this.bars++; this.better = 0; } }
    else this.worse = this.better = 0;
    return this.bars;
  }
  // the number to send now, or 0 (nothing new, or too soon after the last)
  take(now) { if (this.bars === null || this.bars === this.sent || now - this.saidAt < SAY_MS) return 0; this.saidAt = now; return (this.sent = this.bars); }
}

// something's come from another player (p: their entry in net.players). Only a whole number from 1 to 4 is believed
export function heard(p, m, now) {
  p.heard = now;
  if (Number.isInteger(m.sg) && m.sg >= 1 && m.sg <= 4) p.sig = m.sg;
  if (m.t === 'sg') { if (Number.isInteger(m.b) && m.b >= 1 && m.b <= 4) p.sig = m.b; p.sigHold = m.h === 1 ? now + HOLD_MS : 0; if (p.sig === undefined) p.sig = null; }
  else if (m.t === 'p') p.sigHold = 0;
}
export function peerBars(p, now) {
  if (!p || !p.sig) return null;
  if (p.sigHold > now) return p.sig;      // (loading a level: they said so)
  const q = now - (p.heard || now);
  return q >= GONE_MS ? 0 : q >= WEAK_MS ? 1 : p.sig;
}

// ---------------------------------------------------------------- what's shown
const clock = () => performance.now();
// id: a room player's, or 'me' (or your own id). -> 0 (crossed out), 1..4, or null (no bars)
export function barsOf(net, id) {
  if (!net || net.status === 'off' || net.status === 'connecting') return null;
  const me = id === 'me' || (id != null && String(id) === String(net.id));
  if (net.status === 'reconnecting') return me ? 0 : null;      // (our own line's down: nobody else's can be told)
  if (me) { const q = clock() - (net.lastMsg || clock()); return q >= GONE_MS ? 0 : net.meter ? net.meter.bars : null; }
  let p = net.players.get(id); if (!p) for (const x of net.players.values()) if (String(x.id) === String(id)) { p = x; break; }
  return peerBars(p, clock());
}
const words = (v) => (v === 0 ? 'No signal' : `Signal: ${v} of 4 bars`);
const attr = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function html(net, id) {
  const v = barsOf(net, id);
  return `<rs-sig data-sig="${attr(id)}"${v === null ? ' class="none"' : ` class="b${v}" role="img" aria-label="${words(v)}"`}><i></i><i></i><i></i><i></i></rs-sig>`;
}
// every list on the page, kept up to date in place (once a second)
export function paint(net) {
  if (typeof document === 'undefined') return;
  for (const e of document.querySelectorAll('rs-sig[data-sig]')) {
    const v = barsOf(net, e.dataset.sig), c = v === null ? 'none' : 'b' + v;
    if (e.className === c) continue;
    e.className = c; if (v === null) { e.removeAttribute('role'); e.removeAttribute('aria-label'); } else { e.setAttribute('role', 'img'); e.setAttribute('aria-label', words(v)); }
  }
}
// on a canvas: h tall, about 1.4 h wide, its left edge at x, centred on y
export function draw(g, v, x, y, h = 10) {
  if (v === null || v === undefined) return;
  const w = h * 0.24, gap = h * 0.12, W = w * 4 + gap * 3;
  g.save(); g.fillStyle = 'rgba(6,10,34,0.82)'; g.fillRect(x - 2, y - h / 2 - 2, W + 4, h + 4);
  for (let i = 0; i < 4; i++) { const bh = h * (0.34 + i * 0.22); g.fillStyle = i < v ? (v === 1 ? '#ff5a4a' : v === 2 ? '#f0b440' : '#fff3d6') : 'rgba(255,243,214,0.28)'; g.fillRect(x + i * (w + gap), y + h / 2 - bh, w, bh); }
  if (v === 0) { g.strokeStyle = '#ff5a4a'; g.lineWidth = Math.max(1.5, h * 0.16); g.beginPath(); g.moveTo(x - 1, y - h / 2); g.lineTo(x + W + 1, y + h / 2); g.moveTo(x + W + 1, y - h / 2); g.lineTo(x - 1, y + h / 2); g.stroke(); }
  g.restore();
}

// net.js, once a second while it's in a room (or trying to get back into one)
let had = '';
export function tick(net) {
  const now = clock(), M = net.meter, stalled = now - (net.sigLast || now) > 2500; net.sigLast = now;
  if (stalled) { M.forget(); for (const p of net.players.values()) if (p.heard) p.heard = now; net.lastMsg = Math.max(net.lastMsg || 0, now - 1000); }      // (this page was held up: that silence was ours)
  if (net.status === 'on' && net.connected) {
    const loading = net.loading && now - net.loading < 300000; if (loading) M.forget();
    M.judge(now, net.rtt, now - (net.lastMsg || now));
    if (net.players.size) {
      // (a game sending poses carries the number on the next one: nothing of our own to send)
      const posing = now - (net.lastSentAt || -1e9) < 1500, b = posing ? 0 : M.take(now);
      if (b || now - (net.sentAt || 0) >= BEAT_MS) net.send({ t: 'sg', ...(b ? { b } : {}), ...(loading ? { h: 1 } : {}) });
    }
  }
  paint(net);
  // (who has bars at all changed: the lobby lays its name labels out again, for the room they take)
  const who = [...net.players.values()].filter(p => p.sig).map(p => p.id).join() + '|' + (M.bars === null ? '' : 'me');
  if (who !== had && typeof window !== 'undefined') { had = who; window.dispatchEvent(new Event('rs-lobby')); }
}

if (typeof document !== 'undefined' && document.head) {
  const s = document.createElement('style');
  s.textContent = `rs-sig { display: inline-flex; align-items: flex-end; gap: 1px; height: 9px; padding: 2px 2px 1px; margin: 0 4px; border-radius: 3px; background: rgba(6,10,34,0.82); vertical-align: -1px; flex: none; position: relative; }
rs-sig.none { display: none !important; } #lob .nt rs-sig { margin: 0; }
rs-sig > i { display: block; width: 2.5px; height: 3px; background: rgba(255,243,214,0.28); border-radius: 0.5px; }
rs-sig > i:nth-child(2) { height: 5px; } rs-sig > i:nth-child(3) { height: 7px; } rs-sig > i:nth-child(4) { height: 9px; }
rs-sig.b4 > i, rs-sig.b3 > i:nth-child(-n+3) { background: #fff3d6; } rs-sig.b2 > i:nth-child(-n+2) { background: #f0b440; } rs-sig.b1 > i:first-child { background: #ff5a4a; }
rs-sig.b0::before, rs-sig.b0::after { content: ''; position: absolute; left: 0; right: 0; top: 5px; height: 2px; background: #ff5a4a; transform: rotate(35deg); } rs-sig.b0::after { transform: rotate(-35deg); }`;
  document.head.appendChild(s);
}
if (typeof window !== 'undefined') window.RSSig = { html, draw, paint, of: barsOf };
