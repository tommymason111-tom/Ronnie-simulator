// PERF DASHBOARD and iPHONE DIAGNOSTICS (round 1 of the performance overhaul; docs/perf/README.md).
//
// Never loaded in a normal game: main.js fetches this file only when
//   - DIAGNOSTICS is switched on (Settings cog -> GAME -> DIAGNOSTICS, or the address ends ?diag=1; ?diag=0 turns it off;
//     localStorage rs_diag), or
//   - developer mode's dev panel -> PERF tab turns the dashboard on (localStorage rs_perfdash, dev mode only).
// Off, the game's only cost is the load timeline's performance.mark calls (crash.js __pm) and four counters in net.js.
//
// What it keeps, once a second (and every frame, the frame's time):
//   fps (now, the session's average, the 1% low), frame time, slow frames and spikes (with what the game was doing),
//   long tasks (Chromium: Safari has no Long Tasks API, so frame gaps stand in for them there), memory (the JS heap where
//   the browser says: never Safari; three.js's counts of shapes, pictures and shader programs everywhere; an ESTIMATE of
//   the graphics memory the scene holds), draw calls and triangles a frame (every render pass of the frame added up),
//   characters and animation mixers, players, ping, bytes and messages a second each way, the load timeline (the
//   'rs:' marks) and the slowest downloads, errors, lost graphics contexts, the page being hidden and shown.
// The last of it is written to localStorage every 3 s (rs_diag_run), so a page the phone kills leaves its last
// operations behind: the next page load files it under rs_diag_hist (the last 4 sessions) with how it ended. It's written
// at once too at every step the game says it's on (__crashStep) and every mark of the load timeline: a level is built in
// one go that no timer gets into, and that's where phones close pages.
// The report never holds a name, a room's code or an address (scrub), and nothing is sent anywhere: COPY, SHARE and SAVE
// JSON are the only ways out of it. js/lifetime.js knows this file (PERSIST): what it hooks on outlasts a game.
//
// window.__perfmon: { start, stop, report(), text(), open(), close(), on }.
const RUN = 'rs_diag_run', HIST = 'rs_diag_hist', VER = 1;
const now = () => performance.now();
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
const r1 = (n) => Math.round(n * 10) / 10, MB = (n) => Math.round(n / 1048576);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let S = null, booted = false;
// (nobody's name and no room code in what's kept: an error's words can hold either)
function scrub(m) { m = String(m); try { const n = window.RS && window.RS.net || (window.ronnieMP && window.ronnieMP.net), w = [];
    if (n) { if (n.code) w.push(n.code); if (n.name) w.push(n.name); for (const p of n.players.values()) if (p && p.name) w.push(p.name); }
    for (const x of w) { const t = String(x); if (t.length > 1) m = m.split(t).join('<hidden>'); } } catch (e) {}
  return m.replace(/(?:https?|wss?|blob):\/\/[^\s"')]+/g, (u) => u.split(/[?#]/)[0].split('/').pop() || '<address>'); }
const diagOn = () => ls.get('rs_diag') === '1';
const dashOn = () => ls.get('rs_perfdash') === '1' && (() => { try { return sessionStorage.getItem('rs_dev') === '1'; } catch (e) { return false; } })();

// ---- a session the page didn't close: filed with how it ended (once a page load)
function fileLast() {
  if (booted) return; booted = true;
  let prev = null; try { prev = JSON.parse(ls.get(RUN) || 'null'); } catch (e) {}
  if (!prev) return;
  // (closed properly: pagehide marked it. Hidden when it stopped: the system may drop a background page, not a crash.
  // Still on screen at its last beat: the page was killed, or the browser crashed, or the phone was switched off)
  prev.ended = prev.closed ? 'closed' : prev.hidden ? 'dropped in the background' : 'KILLED while on screen';
  let h = []; try { h = JSON.parse(ls.get(HIST) || '[]') || []; } catch (e) {}
  h.unshift(prev); h = h.slice(0, 4);
  while (h.length && !ls.set(HIST, JSON.stringify(h))) h.pop();      // (storage full: the oldest go)
  ls.del(RUN);
}

function state() {
  return { t0: Date.now(), p0: now(), on: false, raf: 0, timer: 0, last: 0,
    ring: new Float32Array(1200), ri: 0, rn: 0,                    // the last frames' times (ms)
    hist: new Uint32Array(3001), frames: 0, sumMs: 0, slow: 0, worst: 0,      // playing frames, by whole ms (3000 = three seconds or more)
    secFrames: 0, secMs: 0, secMax: 0,
    calls: 0, tris: 0, passes: 0, shCalls: 0, drawMs: 0, fCalls: 0, fTris: 0, fPasses: 0, fSh: 0, maxCalls: 0, maxTris: 0, busyN: 0, busyMs: 0, inShadow: false,
    samples: [], trend: [], agg: null, ops: [], spikes: [], errors: [], longs: { n: 0, ms: 0, max: 0, last: [] },
    peak: { heap: 0, tex: 0, geo: 0, prog: 0, gpu: 0, players: 0, chars: 0 }, gpu: null, gpuAt: 0, gpuCost: 0,
    net: { up: 0, down: 0, nUp: 0, nDown: 0, bUp: 0, bDown: 0, mUp: 0, mDown: 0 }, lost: 0, hides: 0, step: '', nPlayers: -1, status: '', cur: {}, saveAt: 0, undo: [] };
}
const op = (k, d) => { if (!S) return; S.ops.push({ t: Math.round((now() - S.p0) / 100) / 10, k, d: d === undefined ? '' : scrub(d).slice(0, 90) }); if (S.ops.length > 60) S.ops.shift(); };

// ---- the frame: its time, what the renderer drew in it (every pass: the world, the glow, first-person arms, and the
// shadows, which three.js leaves out of its own count), and how long the page itself was busy with it (from the frame's
// start until the browser takes its next task: well under the frame's time means it waited for the graphics chip)
const chan = typeof MessageChannel === 'function' ? new MessageChannel() : null; let chanAt = 0;
if (chan) chan.port1.onmessage = () => { if (S && S.on && chanAt) { S.busyN++; S.busyMs += Math.min(1000, now() - chanAt); chanAt = 0; } };
function frame(t) {
  if (!S || !S.on) return; S.raf = requestAnimationFrame(frame);
  const dt = S.last ? t - S.last : 0; S.last = t;
  S.fCalls = S.calls; S.fTris = S.tris; S.fPasses = S.passes; S.fSh = S.shCalls; S.calls = S.tris = S.passes = S.shCalls = 0; if (chan && !chanAt) { chanAt = t; chan.port2.postMessage(0); }
  if (S.fCalls > S.maxCalls) S.maxCalls = S.fCalls; if (S.fTris > S.maxTris) S.maxTris = S.fTris;
  if (!dt || document.hidden || dt > 5000) return;      // (a page that was put away: not a frame)
  S.ring[S.ri] = dt; S.ri = (S.ri + 1) % S.ring.length; if (S.rn < S.ring.length) S.rn++;
  S.secFrames++; S.secMs += dt; if (dt > S.secMax) S.secMax = dt;
  const playing = S.step.startsWith('playing');
  if (playing) { S.frames++; S.sumMs += dt; S.hist[Math.min(3000, Math.round(dt))]++; if (dt > S.worst) S.worst = dt; if (dt > 50) S.slow++; }
  if (dt > 100) { S.spikes.push({ t: Math.round((now() - S.p0) / 100) / 10, ms: Math.round(dt), at: S.step }); if (S.spikes.length > 40) S.spikes.shift(); if (dt > 400) op('freeze', Math.round(dt) + 'ms'); }
}
const pctOf = (hist, n, q) => { if (!n) return 0; let k = Math.ceil(n * q), i = 0; for (; i < hist.length; i++) { k -= hist[i]; if (k <= 0) break; } return i; };
function ringStats() { const n = S.rn; if (!n) return { fps: 0, low: 0, ms: 0 }; const a = Array.from(S.ring.subarray(0, n)).sort((x, y) => x - y); let s = 0; for (const v of a) s += v;
  return { fps: r1(1000 * n / s), ms: r1(s / n), low: r1(1000 / a[Math.min(n - 1, Math.floor(n * 0.99))]) }; }

// ---- an estimate of the graphics memory the scene holds (the pictures the chip has been given, by their pixel's size, plus
// their smaller copies; shapes' arrays, each once however many shapes share it; shadow maps). It's an estimate: what the chip really keeps (compressed, padded) isn't something a page can ask
function gpuEstimate(RS) {
  const a = now(), out = { tex: 0, geo: 0, shadow: 0, nTex: 0, nGeo: 0, big: [] }; if (!RS || !RS.scene) return out;
  const texs = new Set(), geos = new Set(), arrs = new Set(), srcs = new Set(), P = RS.renderer && RS.renderer.properties;
  const arr = (x) => { const d = x && x.isInterleavedBufferAttribute ? x.data : x; if (!d || arrs.has(d)) return; arrs.add(d); const n = d.array ? d.array.BYTES_PER_ELEMENT : 4; out.geo += d.isInterleavedBuffer ? d.count * d.stride * n : d.count * d.itemSize * n; };
  // (bytes a pixel, by three.js's format and type: 1028 one channel, 1030 two; 1017/1018 packed into 16 bits, 1015/1016 floats)
  const px = (t) => { const ch = t.format === 1028 ? 1 : t.format === 1030 ? 2 : 4; return t.type === 1017 || t.type === 1018 ? 2 : ch * (t.type === 1015 ? 4 : t.type === 1016 ? 2 : 1); };
  const tex = (t) => { if (!t || !t.isTexture || texs.has(t)) return; texs.add(t); const im = t.image; let b = 0; if (P && !P.get(t).__webglTexture || srcs.has(t.source)) return; srcs.add(t.source);      // (never sent, or a second name for one that was)
    if (t.isCompressedTexture && t.mipmaps && t.mipmaps.length) { for (const m of t.mipmaps) b += (m.data && m.data.byteLength) || 0; }
    else if (im) { const w = im.videoWidth || im.naturalWidth || im.width || 0, h = im.videoHeight || im.naturalHeight || im.height || 0; b = w * h * px(t) * (t.generateMipmaps !== false ? 1.333 : 1); if (b > 4e6) out.big.push([Math.round(b / 1048576), w + 'x' + h, (t.name || (im.src ? String(im.src).split('/').pop().split('?')[0] : im.tagName || 'data')).slice(0, 28)]); }
    out.tex += b; };
  RS.scene.traverse(o => {
    if (o.isLight && o.shadow && o.shadow.map) out.shadow += o.shadow.map.width * o.shadow.map.height * 8;
    const g = o.geometry; if (g && !geos.has(g) && (!P || g._listeners && g._listeners.dispose && g._listeners.dispose.length)) {      // (three.js listens to a shape from the moment it's sent)
      geos.add(g); const at = g.attributes || {};
      for (const k in at) arr(at[k]); if (g.index) arr(g.index); }
    const ms = o.material; if (ms) for (const m of [].concat(ms)) { if (!m) continue; for (const k in m) { const v = m[k]; if (v && v.isTexture) tex(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) tex(v); } } });
  if (RS.scene.background && RS.scene.background.isTexture) tex(RS.scene.background); if (RS.scene.environment) tex(RS.scene.environment);
  out.nTex = texs.size; out.nGeo = geos.size; out.total = out.tex + out.geo + out.shadow; out.big.sort((x, y) => y[0] - x[0]); out.big = out.big.slice(0, 8);
  S.gpuCost = r1(now() - a); return out;
}

// ---- the step the game says it's on, the moment it changes (crash.js __crashBeat) and at each of the load's marks
const noteStep = () => { const step = String(window.__crashStep || ''); if (S && step !== S.step) { S.step = step; op('step', step); } return step; };

// ---- once a second
function tick() {
  if (!S || !S.on) return; const RS = window.RS, R = RS && RS.renderer, c = {};
  const step = noteStep(); hookRender(R); if (el && !document.body.classList.contains('pm-on')) document.body.classList.add('pm-on');      // (a game's end puts the page's classes back as they were)
  c.t = Math.round((now() - S.p0) / 1000); c.fps = S.secFrames; c.ms = S.secFrames ? r1(S.secMs / S.secFrames) : 0; c.max = Math.round(S.secMax); S.secFrames = 0; S.secMs = 0; S.secMax = 0;
  c.busy = S.busyN ? r1(S.busyMs / S.busyN) : 0; c.draw = c.fps ? r1(S.drawMs / c.fps) : 0; S.busyN = S.busyMs = S.drawMs = 0;
  const pm = performance.memory; c.heap = pm && pm.usedJSHeapSize ? MB(pm.usedJSHeapSize) : 0;
  if (R) { const m = R.info.memory; c.geo = m.geometries; c.tex = m.textures; c.prog = R.info.programs ? R.info.programs.length : 0; c.calls = S.fCalls; c.tris = S.fTris; c.passes = S.fPasses; c.sh = S.fSh; c.px = R.getPixelRatio ? r1(R.getPixelRatio()) : 0; }
  try { const ch = RS && RS.bodySpace ? RS.bodySpace.chars() : []; c.chars = ch.length ?? ch.size; let mx = 0; for (const x of ch) { if (x.rag && x.rag.clips) mx += 2; } c.mix = mx; } catch (e) {}
  const n = RS && RS.net || (window.ronnieMP && window.ronnieMP.net);
  if (n) { c.players = n.connected ? n.players.size + 1 : 0; c.ping = Math.round(n.rtt || 0);
    const N = S.net; c.up = (n.bUp || 0) - N.bUp; c.down = (n.bDown || 0) - N.bDown; c.mUp = (n.nUp || 0) - N.nUp; c.mDown = (n.nDown || 0) - N.nDown;
    if (c.up < 0 || c.down < 0) { c.up = c.down = c.mUp = c.mDown = 0; }
    N.bUp = n.bUp || 0; N.bDown = n.bDown || 0; N.nUp = n.nUp || 0; N.nDown = n.nDown || 0; N.up += c.up; N.down += c.down; N.mUp += c.mUp; N.mDown += c.mDown;
    if (n.status !== S.status) { op('net', n.status); S.status = n.status; }
    if (c.players !== S.nPlayers) { if (S.nPlayers >= 0) op('players', c.players); S.nPlayers = c.players; } }
  const q = window.__quality; if (q) try { c.q = q.tier; } catch (e) {}
  if (now() - S.gpuAt > 10000 && RS && RS.scene && !document.hidden && step.startsWith('playing')) { S.gpuAt = now(); try { S.gpu = gpuEstimate(RS); } catch (e) {} }
  c.gpu = S.gpu ? MB(S.gpu.total) : 0;
  const P = S.peak; for (const k of ['heap', 'tex', 'geo', 'prog', 'gpu', 'players', 'chars']) if (c[k] > P[k]) P[k] = c[k];
  S.cur = c; S.samples.push(c); if (S.samples.length > 120) S.samples.shift();
  // (the long view: ten seconds to a line, six hours of them at most)
  const A = S.agg || (S.agg = { n: 0, fps: 0, min: 1e9, max: 0, heap: 0, tex: 0, geo: 0, gpu: 0, t: c.t });
  if (!document.hidden) { A.n++; A.fps += c.fps; if (c.fps < A.min) A.min = c.fps; if (c.max > A.max) A.max = c.max; A.heap = c.heap; A.tex = c.tex; A.geo = c.geo; A.gpu = c.gpu; A.pl = c.players; A.at = step.slice(0, 24); }
  if (c.t - A.t >= 10) { if (A.n) S.trend.push([A.t, Math.round(A.fps / A.n), A.min, A.max, A.heap, A.tex, A.geo, A.gpu, A.pl || 0, A.at]); if (S.trend.length > 2160) S.trend.shift(); S.agg = null; }
  if (now() - S.saveAt > 3000) save();
  draw();
}
// the page's own record, small enough to write every 3 s: what the next page load finds if this one's killed
function save(closed) {
  if (!S || !diagOn()) return; S.saveAt = now(); const lo = loadTimes();
  const o = { v: VER, build: window.GAME_BUILD, t0: S.t0, last: Date.now(), secs: Math.round((now() - S.p0) / 1000), closed: !!closed, hidden: document.hidden, step: S.step, ua: navigator.userAgent.slice(0, 160), scr: `${innerWidth}x${innerHeight}@${window.devicePixelRatio}`,
    cur: S.cur, peak: S.peak, fps: sessionFps(), spikes: S.spikes.slice(-12), ops: S.ops.slice(-40), errors: S.errors.slice(-10), longs: { n: S.longs.n, ms: Math.round(S.longs.ms), max: Math.round(S.longs.max) }, lost: S.lost, hides: S.hides, load: lo.last, trend: S.trend.slice(-60), gpu: S.gpu && { tex: MB(S.gpu.tex), geo: MB(S.gpu.geo), shadow: MB(S.gpu.shadow), big: S.gpu.big.slice(0, 4) }, mem: memNet() };
  if (!ls.set(RUN, JSON.stringify(o))) { o.trend = []; o.ops = o.ops.slice(-15); ls.set(RUN, JSON.stringify(o)); }
}
const memNet = () => { try { const m = window.__memLast; return m ? { heap: m.heap, geo: m.geo, tex: m.tex, games: m.games, why: m.why } : null; } catch (e) { return null; } };
const sessionFps = () => { const n = S.frames; if (!n) return { frames: 0 }; const p99 = pctOf(S.hist, n, 0.99), p50 = pctOf(S.hist, n, 0.5);
  return { frames: n, avg: r1(1000 * n / S.sumMs), low1: p99 ? r1(1000 / p99) : 0, medMs: p50, p99Ms: p99, worstMs: Math.round(S.worst), slow: S.slow, slowPct: r1(100 * S.slow / n) }; };

// ---- the load timeline: every game this page has loaded, from the 'rs:' marks (go = the tap, or the page for a ?go link)
export function loadTimes() {
  const marks = performance.getEntriesByType('mark').filter(m => m.name.startsWith('rs:')), games = []; let g = null;
  for (const m of marks) { const k = m.name.slice(3); if (k === 'go' || (k === 'game' && (!g || g.game !== undefined))) { g = { at: Math.round(m.startTime) }; games.push(g); }
    if (g && g[k] === undefined) g[k] = Math.round(m.startTime - g.at); }
  const nav = performance.getEntriesByType('navigation')[0];
  const page = nav ? { ttfb: Math.round(nav.responseStart), dom: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd), type: nav.type } : null;
  return { page, games, last: games[games.length - 1] || null };
}
export function resources(top = 12) {
  const rs = performance.getEntriesByType('resource'), by = {}; let bytes = 0, n = 0, cached = 0;
  for (const r of rs) { n++; const b = r.transferSize || 0; bytes += b; if (!b && r.decodedBodySize) cached++; const ext = (r.name.split('?')[0].match(/\.(\w+)$/) || [0, '?'])[1]; const e = by[ext] || (by[ext] = [0, 0]); e[0]++; e[1] += b || r.encodedBodySize || 0; }
  const slow = rs.slice().sort((a, b) => b.duration - a.duration).slice(0, top).map(r => [Math.round(r.duration), Math.round((r.transferSize || r.encodedBodySize || 0) / 1024), r.name.startsWith(location.origin) || /cdn\.jsdelivr/.test(r.name) ? r.name.split('?')[0].split('/').slice(-2).join('/').slice(0, 44) : '(the room server)', Math.round(r.startTime)]);
  return { n, kB: Math.round(bytes / 1024), cached, by, slow, full: rs.length >= 2000 };
}

// ---- the whole report (EXPORT / COPY): this session, and the sessions before it
export function report() {
  let hist = []; try { hist = JSON.parse(ls.get(HIST) || '[]') || []; } catch (e) {}
  const lk = (() => { try { return JSON.parse(ls.get('rs_lastkill') || 'null'); } catch (e) { return null; } })(), le = (() => { try { return JSON.parse(ls.get('rs_lasterr') || 'null'); } catch (e) { return null; } })();
  const gl = (() => { try { const R = window.RS && window.RS.renderer, g = R && R.getContext(), x = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? { gpu: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '', maxTex: g.getParameter(g.MAX_TEXTURE_SIZE), webgl2: !!R.capabilities.isWebGL2 } : null; } catch (e) { return null; } })();
  const o = { what: 'Ronnie Simulator diagnostic report', v: VER, build: window.GAME_BUILD, when: new Date().toISOString(), ua: navigator.userAgent, screen: `${innerWidth}x${innerHeight}@${window.devicePixelRatio}`, cores: navigator.hardwareConcurrency || 0, ramGB: navigator.deviceMemory || 0, gl,
    note: 'heap: only browsers that report it (never Safari). gpu: an estimate from the scene (pictures at 4 bytes a pixel, shapes, shadow maps).',
    previous: hist, lastKill: lk && { at: lk.at, st: lk.st, p: lk.p, md: lk.md, mp: lk.mp ? 1 : 0, mem: lk.mem, v: lk.v }, lastError: le && { k: le.k, m: scrub(le.m || '').slice(0, 160), v: le.v } };
  if (S) { const lo = loadTimes(); Object.assign(o, { secs: Math.round((now() - S.p0) / 1000), step: S.step, now: S.cur, recent: ringStats(), playing: sessionFps(), peak: S.peak, maxCalls: S.maxCalls, maxTris: S.maxTris,
    net: { upKB: Math.round(S.net.up / 1024), downKB: Math.round(S.net.down / 1024), msgsUp: S.net.mUp, msgsDown: S.net.mDown }, gpu: S.gpu && { MB: MB(S.gpu.total), texMB: MB(S.gpu.tex), geoMB: MB(S.gpu.geo), shadowMB: MB(S.gpu.shadow), textures: S.gpu.nTex, shapes: S.gpu.nGeo, biggest: S.gpu.big, costMs: S.gpuCost },
    longTasks: { ...S.longs, ms: Math.round(S.longs.ms), max: Math.round(S.longs.max), supported: !!S.longObs }, spikes: S.spikes, errors: S.errors, contextLost: S.lost, hidden: S.hides, ops: S.ops, load: lo, downloads: resources(), memNet: memNet(), samples: S.samples.slice(-60), trend: S.trend }); }
  return o;
}
// the same, as words: short enough to paste into a message
export function text() {
  const o = report(), L = [], f = o.playing || {}, c = o.now || {};
  L.push(`RONNIE SIMULATOR DIAGNOSTICS ${o.build || ''} ${o.when}`); L.push(`${o.ua}`); L.push(`screen ${o.screen}, ${o.cores} cores${o.ramGB ? ', ' + o.ramGB + 'GB' : ''}${o.gl ? ', ' + o.gl.gpu : ''}`);
  if (S) { L.push(`THIS SESSION ${o.secs}s, now: ${o.step}`);
    L.push(`fps now ${c.fps || 0}, last 20s avg ${o.recent.fps} / 1% low ${o.recent.low}; playing avg ${f.avg || '-'} / 1% low ${f.low1 || '-'} over ${f.frames || 0} frames (median ${f.medMs || '-'}ms, worst ${f.worstMs || '-'}ms, ${f.slowPct || 0}% over 50ms)`);
    L.push(`page busy ${c.busy || '-'}ms a frame (${c.draw || '-'}ms of it drawing); draw calls ${c.calls || 0}, ${c.sh || 0} of them shadows (most ${o.maxCalls}), triangles ${c.tris || 0} (most ${o.maxTris}), passes ${c.passes || 0}, pixel ratio ${c.px || '-'}, quality ${c.q || '-'}`);
    L.push(`memory: heap ${c.heap ? c.heap + 'MB (peak ' + o.peak.heap + ')' : 'not reported'}, pictures ${c.tex} (peak ${o.peak.tex}), shapes ${c.geo} (peak ${o.peak.geo}), shaders ${c.prog}, graphics est ${c.gpu || '-'}MB (peak ${o.peak.gpu})`);
    L.push(`people: ${c.chars || 0} characters, ${c.mix || 0} mixers, ${c.players || 0} in the room, ping ${c.ping || 0}ms, up ${r1((c.up || 0) / 1024)}KB/s ${c.mUp || 0}msg/s, down ${r1((c.down || 0) / 1024)}KB/s ${c.mDown || 0}msg/s`);
    const g = o.load.last; if (g) L.push(`last load (ms from the tap): models ${g.models ?? '-'}, built ${g.built ?? '-'}, first frame ${g.frame1 ?? '-'}, shown ${g.shown ?? '-'}, pictures sent ${g.upload ?? '-'}, shaders done ${g.shaders ?? '-'}`);
    L.push(`long tasks ${o.longTasks.supported ? o.longTasks.n + ' (' + o.longTasks.ms + 'ms, worst ' + o.longTasks.max + 'ms)' : 'not measurable here'}, spikes over 100ms: ${o.spikes.length}, graphics lost ${o.contextLost}x, hidden ${o.hidden}x`);
    if (o.spikes.length) L.push('SPIKES ' + o.spikes.slice(-8).map(s => `${s.t}s ${s.ms}ms @${s.at}`).join('; '));
    if (o.errors.length) L.push('ERRORS ' + o.errors.slice(-6).map(e => `${e.t}s ${e.k}: ${e.m}`).join('; '));
    L.push('LAST OPERATIONS ' + o.ops.slice(-14).map(x => `${x.t}s ${x.k} ${x.d}`).join('; ')); }
  for (const p of o.previous) { const pc = p.cur || {}, pf = p.fps || {};
    L.push(`EARLIER SESSION ${p.build || ''} ${new Date(p.t0).toISOString().slice(0, 16)} ${p.secs}s: ${p.ended}, during: ${p.step}; fps ${pc.fps || 0}, playing avg ${pf.avg || '-'} / 1% low ${pf.low1 || '-'}; heap ${pc.heap || '-'}MB, pictures ${pc.tex || '-'}, shapes ${pc.geo || '-'}, graphics est ${pc.gpu || '-'}MB (peaks: ${JSON.stringify(p.peak || {})}); players ${pc.players || 0}; lost graphics ${p.lost || 0}x`);
    if (p.ops && p.ops.length) L.push('  its last operations: ' + p.ops.slice(-10).map(x => `${x.t}s ${x.k} ${x.d}`).join('; '));
    if (p.errors && p.errors.length) L.push('  its errors: ' + p.errors.slice(-4).map(e => `${e.k}: ${e.m}`).join('; ')); }
  if (o.lastKill) L.push(`crash.js last kill: ${new Date(o.lastKill.at).toISOString().slice(0, 16)} during ${o.lastKill.st} (${o.lastKill.p}/${o.lastKill.md})`);
  if (o.lastError) L.push(`crash.js last error: ${o.lastError.k}: ${o.lastError.m}`);
  return L.join('\n');
}

// ---- hooks (all taken off again by stop)
function hookRender(R) {
  if (!R || R.__pmHooked || !S) return; R.__pmHooked = true;
  const was = R.render, upd = R.info.update, sm = R.shadowMap, shWas = sm.render; let deep = 0;
  R.info.update = function (count, mode, n) { if (S && S.on) { S.calls++; if (S.inShadow) S.shCalls++; if (mode === 4) S.tris += n * count / 3; } return upd.call(this, count, mode, n); };
  sm.render = function () { if (S) S.inShadow = true; try { return shWas.apply(this, arguments); } finally { if (S) S.inShadow = false; } };
  R.render = function (sc, cam) { const a = now(); deep++; try { return was.call(this, sc, cam); } finally { deep--; if (S && S.on && !deep) { S.passes++; S.drawMs += now() - a; } } };
  const mine = [R.render, R.info.update, sm.render];
  S.undo.push(() => { if (R.render === mine[0]) R.render = was; if (R.info.update === mine[1]) R.info.update = upd; if (sm.render === mine[2]) sm.render = shWas; R.__pmHooked = false; });
}
function hook() {
  const L = (t, k, f, o) => { t.addEventListener(k, f, o); S.undo.push(() => t.removeEventListener(k, f, o)); };
  const err = (k, m) => { S.errors.push({ t: Math.round((now() - S.p0) / 100) / 10, k, m: scrub(m).slice(0, 160), at: S.step }); if (S.errors.length > 30) S.errors.shift(); op('error', k + ': ' + scrub(m).slice(0, 60)); save(); };
  L(window, 'error', (e) => { if (e && e.message) err('error', e.message + (e.filename ? ' @' + String(e.filename).split('/').pop().split('?')[0] + ':' + e.lineno : '')); });
  L(window, 'unhandledrejection', (e) => err('promise', e && e.reason && (e.reason.message || e.reason)));
  L(window, 'webglcontextlost', () => { S.lost++; err('graphics', 'context lost'); }, true);
  L(window, 'webglcontextrestored', () => op('graphics', 'context back'), true);
  L(document, 'visibilitychange', () => { op(document.hidden ? 'hidden' : 'shown'); if (document.hidden) S.hides++; S.last = 0; save(); });
  L(window, 'pagehide', () => save(true));
  L(window, 'pageshow', (e) => { if (e.persisted) op('back from the page cache'); });
  L(window, 'online', () => op('online')); L(window, 'offline', () => op('offline'));
  L(window, 'orientationchange', () => op('turned', `${innerWidth}x${innerHeight}`));
  // (each step and load mark, noted and written down as it happens)
  for (const k of ['__crashBeat', '__pm']) { const f = window[k]; if (typeof f !== 'function') continue;
    const g = window[k] = function (n) { const r = f.apply(this, arguments); if (S && S.on) { noteStep(); if (k === '__pm') op('load', n); save(); } return r; }; S.undo.push(() => { if (window[k] === g) window[k] = f; }); }
  try { const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) { S.longs.n++; S.longs.ms += e.duration; if (e.duration > S.longs.max) S.longs.max = e.duration; S.longs.last.push([Math.round(e.startTime), Math.round(e.duration), S.step.slice(0, 24)]); if (S.longs.last.length > 30) S.longs.last.shift(); } });
    po.observe({ type: 'longtask', buffered: true }); S.longObs = po; S.undo.push(() => po.disconnect()); } catch (e) {}
}

// ---- what's on the screen: one thin line of numbers (the FPS / PING readout is hidden while it's up), and the report
// page, which is a page like Settings, not part of the HUD
let el = null, panel = null;
// (the readout is one thin line right along the bottom edge, under the stick and the buttons. Every other second it checks
// nothing else of the HUD is there (the page's boxes and the game's 3D ones); if something is, it goes to the top edge, and
// if that's taken too it hides until there's room: it never sits on anything and never comes into the middle)
function hudRects() {
  const W = innerWidth, H = innerHeight, out = [];
  const walk = (e, d) => { if (e === el || e === panel || e.tagName === 'CANVAS' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE' || e.id === 'loadscreen' || e.id === 'start') return;
    if (e.checkVisibility ? !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : !e.getClientRects().length) return;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) { if (d < 4) for (const c of e.children) walk(c, d + 1); return; }
    if (r.width * r.height > 0.3 * W * H || !e.id && d < 4 && e.children.length) { if (d < 4) for (const c of e.children) walk(c, d + 1); return; }      // (a holder: what's in it)
    out.push(r); };
  for (const e of document.body.children) walk(e, 0);
  try { for (const n of (window.RS && window.RS.notes ? window.RS.notes() : [])) out.push({ left: n.x0, top: n.y0, right: n.x1, bottom: n.y1 }); } catch (e) {}
  return out;
}
function place() {
  if (!el) return; const H = innerHeight, h = el.offsetHeight || 13, rs = hudRects(), free = (y0, y1) => !rs.some(r => r.bottom > y0 + 1 && r.top < y1 - 1 && r.right > 0 && r.left < innerWidth);
  const where = free(H - h, H) ? 'bottom' : free(0, h) ? 'top' : 'none';
  if (where !== el.dataset.at) { el.dataset.at = where; el.style.visibility = where === 'none' ? 'hidden' : ''; el.style.top = where === 'top' ? '0' : 'auto'; el.style.bottom = where === 'top' ? 'auto' : '0'; }
}
function draw() {
  if (!el || !S) return; const c = S.cur, rs = ringStats(), k = (n) => n >= 1e6 ? r1(n / 1e6) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n;
  el.innerHTML = `<b>${c.fps || 0}</b>fps ${rs.ms}ms 1%<b>${rs.low}</b> ${c.calls || 0}dc ${k(c.tris || 0)}tri ${c.heap ? c.heap + 'MB ' : ''}${c.tex || 0}tex ${c.geo || 0}geo${c.gpu ? ' ~' + c.gpu + 'MBgpu' : ''}${c.players ? ` ${c.players}P ${c.ping}ms ${r1((c.down || 0) / 1024)}\u2193${r1((c.up || 0) / 1024)}\u2191KB/s` : ''}${diagOn() ? ' <i>REC</i>' : ''}`;
  // (always the whole line: the letters shrink to fit a narrow phone)
  let f = 10; el.style.fontSize = f + 'px'; while (f > 6.5 && el.scrollWidth > el.clientWidth + 1) { f -= 0.5; el.style.fontSize = f + 'px'; }
  if (!(S.cur.t % 2)) place();
  if (panel && panel.classList.contains('on') && now() - (panel.__at || 0) > 1900) fill();
}
const CSS = `#pm-dash{position:fixed;left:0;right:0;bottom:0;z-index:61;height:13px;box-sizing:border-box;background:rgba(0,0,0,.78);color:#fff;font:600 10px/13px ui-monospace,Menlo,monospace;padding:0 3px;text-align:center;white-space:nowrap;overflow:hidden;cursor:pointer;pointer-events:auto;-webkit-user-select:none;user-select:none}
#pm-dash b{color:#a8d08d}#pm-dash i{color:#ff5252;font-style:normal}
body.pm-on #net-stats{display:none!important}
body:not(.ready) #pm-dash,body.paused #pm-dash{display:none}
#pm-panel{position:fixed;inset:0;z-index:100000;background:#11141a;color:#e8ecf2;font:500 12px/1.4 ui-monospace,Menlo,monospace;display:none;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));box-sizing:border-box}
#pm-panel.on{display:flex}
#pm-panel .pm-bar{display:flex;flex-wrap:wrap;gap:6px;flex:0 0 auto;padding-bottom:8px}
#pm-panel .pm-bar button{flex:1 1 30%;min-height:44px;border:0;border-radius:9px;background:#2a3140;color:#fff;font:700 12px/1.1 ui-monospace,Menlo,monospace;padding:6px 4px}
#pm-panel .pm-bar button.x{background:#7a1f2a}
#pm-panel .pm-body{flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;-webkit-user-select:text;user-select:text}
#pm-panel h4{margin:10px 0 3px;font:800 12px/1.2 ui-monospace,Menlo,monospace;color:#f0b440}
#pm-panel table{border-collapse:collapse;width:100%}#pm-panel td{padding:1px 6px 1px 0;vertical-align:top;word-break:break-word}#pm-panel td:first-child{color:#9aa6b8;white-space:nowrap;width:1%}
#pm-panel .pm-bad{color:#ff7b7b}#pm-panel .pm-note{color:#9aa6b8;margin:4px 0}`;
function ui() {
  if (el) return;
  const st = document.createElement('style'); st.id = 'pm-css'; st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'pm-dash'; el.textContent = 'PERF…'; document.body.appendChild(el); document.body.classList.add('pm-on');
  el.addEventListener('click', () => open()); place();
}
const row = (k, v) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`;
function fill() {
  if (!panel) return; panel.__at = now(); const o = report(), b = panel.querySelector('.pm-body'), keep = b.scrollTop; let h = '';
  if (S) { const c = o.now || {}, f = o.playing || {}, g = o.load.last, d = o.downloads;
    h += `<h4>NOW (${o.secs}s) · ${esc(o.step)}</h4><table>` +
      row('fps', `${c.fps || 0} now · ${o.recent.fps} avg / ${o.recent.low} 1% low (last 20s) · frame ${o.recent.ms}ms`) +
      row('playing', f.frames ? `${f.avg} avg / ${f.low1} 1% low · median ${f.medMs}ms · worst ${f.worstMs}ms · ${f.slowPct}% over 50ms (${f.frames} frames)` : 'no frames yet') +
      row('page busy', `${c.busy || '-'}ms of each frame (${c.draw || '-'}ms sending the picture); the rest is waiting for the graphics chip or the screen`) +
      row('drawing', `${c.calls || 0} draw calls, ${c.sh || 0} of them shadows (most ${o.maxCalls}) · ${c.tris || 0} triangles (most ${o.maxTris}) · ${c.passes || 0} passes · pixel ratio ${c.px || '-'} · ${esc(c.q || '-')}`) +
      row('memory', `${c.heap ? `heap ${c.heap}MB (peak ${o.peak.heap})` : 'heap: this browser does not say'} · ${c.tex || 0} textures (peak ${o.peak.tex}) · ${c.geo || 0} geometries (peak ${o.peak.geo}) · ${c.prog || 0} shaders`) +
      row('graphics', o.gpu ? `about ${o.gpu.MB}MB in the scene (pictures ${o.gpu.texMB}, shapes ${o.gpu.geoMB}, shadows ${o.gpu.shadowMB}; an estimate) · biggest: ${o.gpu.biggest.slice(0, 3).map(x => esc(`${x[0]}MB ${x[1]} ${x[2]}`)).join(', ') || '-'}` : 'measured every 10s while playing') +
      row('people', `${c.chars || 0} characters · ${c.mix || 0} mixers · ${c.players || 0} in the room`) +
      row('network', c.players ? `ping ${c.ping}ms · down ${r1((c.down || 0) / 1024)}KB/s ${c.mDown}msg/s · up ${r1((c.up || 0) / 1024)}KB/s ${c.mUp}msg/s · session ${o.net.downKB}KB down ${o.net.upKB}KB up` : 'not in a room') +
      row('server', 'a relay: it passes messages on and has no tick of its own; the ping is how quickly it answers') +
      row('main thread', `${o.longTasks.supported ? `${o.longTasks.n} long tasks, ${o.longTasks.ms}ms in all, worst ${o.longTasks.max}ms` : 'long tasks: not measurable in this browser (see spikes)'} · graphics lost ${o.contextLost}x · hidden ${o.hidden}x`) + '</table>';
    h += '<h4>LOADING (ms from the tap)</h4><table>' + (o.load.page ? row('page', `first byte ${o.load.page.ttfb} · DOM ${o.load.page.dom} · load ${o.load.page.load} (${esc(o.load.page.type)})`) : '') +
      o.load.games.slice(-4).map((x, i) => row('game ' + (i + 1), `squad ${x.models ?? '-'} · place built ${x.built ?? '-'} (${x.built !== undefined && x.build !== undefined ? x.built - x.build : '-'} building) · first frame ${x.frame1 ?? '-'} · <b>playable ${x.shown ?? '-'}</b> · pictures sent ${x.upload ?? '-'} · shaders done ${x.shaders ?? '-'}`)).join('') +
      row('downloads', `${d.n} files, ${d.kB}KB over the network, ${d.cached} from the cache${d.full ? ' (list full)' : ''}`) + row('slowest', d.slow.slice(0, 8).map(x => esc(`${x[0]}ms ${x[1]}KB ${x[2]}`)).join('<br>')) + '</table>';
    h += `<h4>SPIKES over 100ms (${o.spikes.length})</h4><div>${o.spikes.slice(-12).reverse().map(s => esc(`${s.t}s  ${s.ms}ms  ${s.at}`)).join('<br>') || 'none'}</div>`;
    h += `<h4>ERRORS (${o.errors.length})</h4><div class="pm-bad">${o.errors.slice(-10).reverse().map(e => esc(`${e.t}s ${e.k}: ${e.m} (${e.at})`)).join('<br>') || '<span class="pm-note">none</span>'}</div>`;
    h += `<h4>LAST OPERATIONS</h4><div>${o.ops.slice(-20).reverse().map(x => esc(`${x.t}s  ${x.k}  ${x.d}`)).join('<br>')}</div>`; }
  else h += '<div class="pm-note">Not recording. Switch DIAGNOSTICS on in Settings (GAME), then play: this page fills in.</div>';
  h += `<h4>EARLIER SESSIONS (${o.previous.length})</h4>` + (o.previous.map(p => { const pc = p.cur || {}, pf = p.fps || {};
    return `<table>${row('when', esc(`${new Date(p.t0).toLocaleString()} · ${p.secs}s · ${p.build || ''}`))}${row('ended', `<span class="${/KILLED/.test(p.ended) ? 'pm-bad' : ''}">${esc(p.ended)}</span> during: ${esc(p.step || '?')}`)}${row('then', esc(`fps ${pc.fps || 0} · playing ${pf.avg || '-'} avg / ${pf.low1 || '-'} 1% low · heap ${pc.heap || '-'}MB · ${pc.tex || '-'} tex · ${pc.geo || '-'} geo · ~${pc.gpu || '-'}MB gpu · ${pc.players || 0} players`))}${row('last ops', (p.ops || []).slice(-8).map(x => esc(`${x.t}s ${x.k} ${x.d}`)).join('<br>'))}${p.errors && p.errors.length ? row('errors', `<span class="pm-bad">${p.errors.slice(-4).map(e => esc(`${e.k}: ${e.m}`)).join('<br>')}</span>`) : ''}</table>`; }).join('<hr style="border:0;border-top:1px solid #2a3140">') || '<div class="pm-note">none recorded yet</div>');
  h += `<div class="pm-note">${esc(o.note)} ${esc(o.ua)}</div>`;
  b.innerHTML = h; b.scrollTop = keep;
}
export function open() {
  if (!panel) { if (!document.getElementById('pm-css')) { const st = document.createElement('style'); st.id = 'pm-css'; st.textContent = CSS; document.head.appendChild(st); }
    panel = document.createElement('div'); panel.id = 'pm-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Performance report');
    panel.innerHTML = '<div class="pm-bar"><button data-a="copy">COPY REPORT</button><button data-a="share">SHARE</button><button data-a="json">SAVE JSON</button><button data-a="clear">CLEAR HISTORY</button><button data-a="close" class="x">CLOSE</button></div><div class="pm-body"></div>';
    document.body.appendChild(panel);
    const say = (b, t) => { const was = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 1400); };
    // (taps stay in the page: the game under it never sees them)
    for (const k of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel', 'touchmove']) panel.addEventListener(k, (e) => e.stopPropagation());
    panel.addEventListener('click', async (e) => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
      if (a === 'close') return close();
      if (a === 'clear') { ls.del(HIST); fill(); return say(b, 'CLEARED'); }
      if (a === 'copy') { const t = text(); try { await navigator.clipboard.writeText(t); say(b, 'COPIED'); } catch (er) { const ta = document.createElement('textarea'); ta.value = t; panel.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); say(b, ok ? 'COPIED' : 'COPY FAILED'); } return; }
      const json = JSON.stringify(report(), null, 1), name = `ronnie-diagnostics-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
      if (a === 'share') { try { const f = new File([json], name, { type: 'application/json' }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Ronnie Simulator diagnostics', text: text().slice(0, 1500) }); else if (navigator.share) await navigator.share({ title: 'Ronnie Simulator diagnostics', text: text() }); else say(b, 'NO SHARING HERE'); } catch (er) { if (!er || er.name !== 'AbortError') say(b, 'SHARE FAILED'); } return; }
      if (a === 'json') { try { const u = URL.createObjectURL(new Blob([json], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = name; panel.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); say(b, 'SAVED'); } catch (er) { say(b, 'SAVE FAILED'); } } });
  }
  panel.classList.add('on'); fill(); op('report opened');
}
export function close() { if (panel) panel.classList.remove('on'); }

export function start() {
  fileLast();
  if (S && S.on) { if (el) el.style.display = ''; return api; }
  S = state(); S.on = true; S.step = String(window.__crashStep || '');
  op('start', `${window.GAME_BUILD || ''} ${innerWidth}x${innerHeight}@${window.devicePixelRatio}`); op('step', S.step);
  hook(); ui(); S.raf = requestAnimationFrame(frame); S.timer = setInterval(tick, 1000); tick();
  return api;
}
export function stop() {
  if (!S) return; S.on = false; cancelAnimationFrame(S.raf); clearInterval(S.timer); for (const f of S.undo) try { f(); } catch (e) {}
  if (diagOn()) save(true); else ls.del(RUN);
  if (el) { el.remove(); el = null; } document.body.classList.remove('pm-on'); S = null;
}
const api = { start, stop, report, text, open, close, loadTimes, resources, get on() { return !!(S && S.on); }, get state() { return S; }, wanted: () => diagOn() || dashOn() };
export const wanted = api.wanted;
window.__perfmon = api;
fileLast();
