// NET METER for multiplayer tests (page.addInitScript): what this game sends and gets over its room connection, what
// handling it costs, how its frames run, and (when tracing) where it draws everyone, on the clock every page shares
// (performance.timeOrigin + now: the same machine), so one game's real position can be lined up with what the others
// drew. window.__nm:
//   up / down   { type: [messages, bytes] }   upB, downB, upN, downN   handleMs / handleN / handleMax (ms in onmessage)
//   maxBuf      the most ever waiting to go out (WebSocket.bufferedAmount)
//   ev          the connection's story: open / close (code, clean) / error, with times
//   frames      [{ t, dt, cpu }] each animation frame: time since the last one and the JS time spent in it
//   long        long tasks (over 50ms) as they happen
//   trace       [{ t, me:[x,z], id, o:{ id:[x,z] }, sq:{ id:[x,z] } }] while __nm.tracing (every frame, at most 60 a second)
//   snap()      the numbers now (and resets the per-window counters with snap(true))
(() => {
  if (window.__nm) return;
  const now = () => performance.timeOrigin + performance.now();
  const N = window.__nm = { t0: now(), up: {}, down: {}, upB: 0, downB: 0, upN: 0, downN: 0, handleMs: 0, handleN: 0, handleMax: 0, maxBuf: 0, ev: [], frames: [], long: [], trace: [], tracing: false, frameLog: false };
  const typeOf = (s) => { if (typeof s !== 'string') return '?bin'; const k = s.indexOf('"t":"'); return k < 0 || k > 60 ? '?' : s.slice(k + 5, s.indexOf('"', k + 5)).slice(0, 16); };
  const add = (o, t, b) => { const e = o[t] || (o[t] = [0, 0]); e[0]++; e[1] += b; };
  const WS = window.WebSocket;
  class MeterWS extends WS {
    constructor(url, ...a) { super(url, ...a); const born = now(), u = String(url).replace(/[?].*$/, ''); N.ev.push({ t: born, k: 'connect', u });
      this.addEventListener('open', () => N.ev.push({ t: now(), k: 'open', ms: Math.round(now() - born) }));
      this.addEventListener('close', (e) => N.ev.push({ t: now(), k: 'close', code: e.code, clean: e.wasClean, reason: String(e.reason || '').slice(0, 40), after: Math.round(now() - born) }));
      this.addEventListener('error', () => N.ev.push({ t: now(), k: 'error' })); }
    send(d) { const b = typeof d === 'string' ? d.length : (d.byteLength || d.size || 0); add(N.up, typeOf(d), b); N.upB += b; N.upN++; super.send(d); const q = this.bufferedAmount; if (q > N.maxBuf) N.maxBuf = q; }
    set onmessage(f) { super.onmessage = typeof f !== 'function' ? f : (ev) => { const d = ev.data, b = typeof d === 'string' ? d.length : 0; add(N.down, typeOf(d), b); N.downB += b; N.downN++;
      const a = performance.now(); try { return f.call(this, ev); } finally { const ms = performance.now() - a; N.handleMs += ms; N.handleN++; if (ms > N.handleMax) N.handleMax = ms; } }; }
    get onmessage() { return super.onmessage; }
  }
  window.WebSocket = MeterWS;
  // frames: every animation frame callback timed (the game's loop is one; three.js asks for each frame this way)
  const raf = window.requestAnimationFrame.bind(window); let lastF = 0;
  window.requestAnimationFrame = (cb) => raf((ts) => { const a = performance.now(); try { cb(ts); } finally { if (N.frameLog) { const t = now(), cpu = performance.now() - a; N.frames.push({ t, dt: lastF ? t - lastF : 0, cpu }); if (N.frames.length > 20000) N.frames.splice(0, 10000); lastF = t; } } });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { N.long.push({ t: performance.timeOrigin + e.startTime, ms: Math.round(e.duration) }); if (N.long.length > 2000) N.long.shift(); } }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  // where everyone is drawn (and where I really am), each frame while tracing: hooked onto the game's own frame
  let lastT = 0;
  const sample = () => { if (!N.tracing || !window.RS || !RS.player || !RS.net) return; const t = now(); if (t - lastT < 16) return; lastT = t;
    const P = RS.player, s = { t, me: [+P.head.x.toFixed(3), +P.head.z.toFixed(3)], id: RS.net.id, o: {}, sq: {} };
    for (const p of RS.net.players.values()) { const av = p.avatar; if (av && av.headPos) { try { const h = av.headPos(); s.o[p.id] = [+h.x.toFixed(3), +h.z.toFixed(3)]; } catch (e) {} } }
    for (const c of RS.cast || []) { const r = c && c.rag && c.rag.root; if (r && c.id && !c.disposed) s.sq[c.id] = [+r.x.toFixed(3), +r.z.toFixed(3)]; }
    N.trace.push(s); if (N.trace.length > 12000) N.trace.splice(0, 6000); };
  const hook = setInterval(() => { if (window.RS && RS.onFrame) { RS.onFrame.push(sample); clearInterval(hook); } }, 200);
  const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
  let w0 = { t: now(), upB: 0, downB: 0, upN: 0, downN: 0, handleMs: 0, up: {}, down: {} };
  N.snap = (reset = false) => { const t = now(), secs = Math.max(0.001, (t - w0.t) / 1000), diff = (a, b) => { const o = {}; for (const k in a) { const x = a[k], y = b[k] || [0, 0]; if (x[0] - y[0]) o[k] = [x[0] - y[0], x[1] - y[1]]; } return o; };
    const fr = N.frames.filter(f => f.t > w0.t && f.dt > 0), dts = fr.map(f => f.dt), cpus = fr.map(f => f.cpu);
    const net = window.RS && RS.net;
    const r = { secs, upBps: (N.upB - w0.upB) / secs, downBps: (N.downB - w0.downB) / secs, upMps: (N.upN - w0.upN) / secs, downMps: (N.downN - w0.downN) / secs, handleMsPerS: (N.handleMs - w0.handleMs) / secs, handleMax: N.handleMax,
      up: diff(N.up, w0.up), down: diff(N.down, w0.down), maxBuf: N.maxBuf, frames: fr.length, fps: fr.length / secs, dtP50: pct(dts, 0.5), dtP95: pct(dts, 0.95), dtP99: pct(dts, 0.99), dtMax: Math.max(0, ...dts), cpuP50: pct(cpus, 0.5), cpuP95: pct(cpus, 0.95),
      long: N.long.filter(l => l.t > w0.t).length, longMax: Math.max(0, ...N.long.filter(l => l.t > w0.t).map(l => l.ms)), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      rtt: net ? Math.round(net.rtt || 0) : null, status: net ? net.status : null, drops: net ? net.drops || 0 : 0, bad: net ? net.badMsgs || 0 : 0, players: net ? net.players.size : 0, host: net ? !!net.host : null, id: net ? net.id : null, ev: N.ev.filter(e => e.t > w0.t) };
    if (reset) { w0 = { t, upB: N.upB, downB: N.downB, upN: N.upN, downN: N.downN, handleMs: N.handleMs, up: JSON.parse(JSON.stringify(N.up)), down: JSON.parse(JSON.stringify(N.down)) }; N.handleMax = 0; N.maxBuf = 0; }
    return r; };
})();
