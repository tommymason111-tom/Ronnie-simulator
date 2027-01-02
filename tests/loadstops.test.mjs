// LOADING NEVER STOPS THE PAGE FOR LONG (js/breath.js, js/crew.js, js/drawturns.js, shaderwarm.js warmFirst): a place used to
// be built in one go, the page stopped dead behind its loading screen (crash reports: 14 s on an iPhone, 16 to 20 s on an
// iPad; here 22.7 s in the pub on 2.31.476, with no slowdown). Now it's built in turns. Each place loaded on an upright phone, and the
// longest single stop (the browser's own "longtask" list): under LIMIT ms while the place is made, and under DRAW ms once it's
// being drawn for the first time (main.js firstReady, till you can play), where a stop is mostly the software drawing.
// The limits go up with how slow this machine is (a fixed sum, timed in the page as it opens), never down.
// THE TITLE too (PLACES=title): opened by a browser that's never seen it, till Ronnie and the food round him are up: no stop over TITLE ms. He and his food were
// made in one go, 1.3 s here and several on a slow machine, the first thing every player saw (ronnieHero.js, 2026-12-24)
// And nothing let go of too soon: no picture sent once its canvas was emptied, and the glow still on.
// PLACES=title,pub,shop   TITLE=n   LIMIT=n   DRAW=n   PROFILE=1 (names the functions in the longest stops)   Simulated: the drawing's done in software here, which makes stops a real chip wouldn't have.
import { launch, newPage, checker } from './lib/game.mjs';
const PLACES = (process.env.PLACES ?? 'title,pub,shop,garden,restaurant').split(',').filter(Boolean), LIMIT = +(process.env.LIMIT || 1200), DRAW = +(process.env.DRAW || 4500), TITLE = +(process.env.TITLE || 300);

// (asked for before the page is opened; the answer's called with the stops to be named, [at, how long])
async function profile(p) {
  // (PROFILE=1: what the page was running in its longest stops, from the browser's own profiler)
  // (and which call to the graphics chip it was waiting in, over 100 ms)
  if (process.env.PROFILE) await p.addInitScript(() => { const L = window.__chip = [], G = WebGL2RenderingContext.prototype; for (const n of Object.getOwnPropertyNames(G)) { const d = Object.getOwnPropertyDescriptor(G, n); if (!d || typeof d.value !== 'function' || n === 'constructor') continue; const f = d.value;
    G[n] = function (...a) { const t = performance.now(), v = f.apply(this, a), ms = performance.now() - t; if (ms > 100) { const q = a[a.length - 1], im = q && q.width ? ` ${q.constructor.name} ${q.width}x${q.height}${q.src ? ' ' + String(q.src).slice(-60) : ''}` : ''; L.push([Math.round(t), Math.round(ms), n + im, String(new Error().stack).split('\n').slice(2, 6).map(x => x.trim().replace(/^at /, '').replace(/\(?http:..game.local.|\?v=[\w.]+/g, '')).join(' < ')]); } return v; }; } });
  let cd = null; if (process.env.PROFILE) { cd = await p.context().newCDPSession(p); await cd.send('Profiler.enable'); await cd.send('Profiler.setSamplingInterval', { interval: 4000 }); await cd.send('Performance.enable'); await cd.send('Profiler.start'); }
  return async (stops) => {
    if (process.env.PROFILE) for (const x of await p.evaluate(() => (window.__chip || []).sort((a, b) => b[1] - a[1]).slice(0, 8))) console.log(`  chip: ${x[2]} ${x[1]} ms at ${x[0]}: ${x[3]}`);
    if (cd) { const now = await p.evaluate(() => performance.now()), mono = (await cd.send('Performance.getMetrics')).metrics.find(m => m.name === 'Timestamp').value * 1000, { profile: P } = await cd.send('Profiler.stop'), par = new Map(), node = new Map(P.nodes.map(n => [n.id, n])); for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
      for (const [a, d] of stops) { const lo = (a - now + mono) * 1000, hi = lo + d * 1000, all = new Map(), self = new Map(); let ts = P.startTime; const name = (n) => `${n.callFrame.functionName || 'anon'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber}`; P.samples.forEach((id, i) => { ts += P.timeDeltas[i]; if (ts < lo || ts > hi) return; const w = P.timeDeltas[i] / 1000, seen = new Set(), me = name(node.get(id)); self.set(me, (self.get(me) || 0) + w); for (let k = id; k !== undefined; k = par.get(k)) { const nm = name(node.get(k)); if (!seen.has(nm)) { seen.add(nm); all.set(nm, (all.get(nm) || 0) + w); } } });
        const top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(x => `${Math.round(x[1])} ${x[0]}`).join('\n      '); console.log(`  STOP ${d} ms at ${a}\n    in all:\n      ${top(all, 14)}\n    itself:\n      ${top(self, 6)}`); } }
  };
}

// (the page's own work in each stop, longest first: the time its scripts ran in it, from the browser's own list of long frames, as fivessoak does. The rest of a stop is the
// page waiting for its last picture to be drawn, in software here: 1.3 s of it on GitHub's machines and next to none on a chip. A script that asks the chip something, or sends
// it something huge, waits inside its own time: that counts. A browser without that list: the whole stop counts)
const ours = (S, from) => S.list.filter(x => x[0] >= from).map(([t, d]) => { const L = S.sc.map(([a, l, n]) => [Math.min(t + d, a + l) - Math.max(t, a), n]).filter(x => x[0] > 0).sort((x, y) => y[0] - x[0]), own = S.loaf ? Math.round(L.reduce((n, x) => n + x[0], 0)) : d; return { t, d, own, who: L[0] ? L[0][1] : '' }; }).sort((x, y) => y.own - x.own || y.d - x.d);
const told = (L, from = 0) => `the page's own longest stops ${L.slice(0, 5).map(x => `${x.own} at ${((x.t - from) / 1000).toFixed(1)} s`).join(', ') || 'none'}, in ms`, rest = (L) => { const W = L.map(x => x.d - x.own).filter(x => x > 100).sort((x, y) => y - x); return W.length ? `; the drawing's, not ours: ${W.slice(0, 4).join(', ')} ms${W.length > 4 ? ` and ${W.length - 4} more over 100` : ''}` : ''; };

async function title(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.addInitScript(() => { const S = window.__stops = { list: [], sc: [], loaf: (PerformanceObserver.supportedEntryTypes || []).includes('long-animation-frame'), made: 0, up: 0, fed: 0 }, t = performance.now(); let a = 1; for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); S.a = a; S.sum = S.from = performance.now(); S.sum -= t;
      new PerformanceObserver(l => { for (const e of l.getEntries()) S.list.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
      if (S.loaf) new PerformanceObserver(l => { for (const e of l.getEntries()) for (const x of e.scripts || []) S.sc.push([x.startTime, x.duration, (x.sourceFunctionName || x.invoker || '?') + ' ' + String(x.sourceURL || '').split('/').pop().split('?')[0]]); }).observe({ type: 'long-animation-frame', buffered: true });
      // (he's there: two frames after the first whole picture of him is drawn on his canvas. window.ronnieHero is no good for it: it used to be set before that picture was
      // drawn, a second and more early on a slow machine. One dot of him, or something drawn off the page, isn't it)
      const G = WebGL2RenderingContext.prototype, wrap = (k, f) => { const was = G[k]; G[k] = function (...a) { f(this, a); return was.apply(this, a); }; }; let drawn = 0, seen = 0;
      wrap('enable', (g, a) => { if (a[0] === 3089) g.__dot = true; }); wrap('disable', (g, a) => { if (a[0] === 3089) g.__dot = false; }); wrap('bindFramebuffer', (g, a) => { g.__off = !!a[1]; });
      for (const k of ['drawElements', 'drawArrays']) wrap(k, (g) => { if (g.__dot || g.__off || !g.canvas.dataset) return; if (g.canvas.dataset.hero) drawn++; else if (g.canvas.isConnected && ++g.__n > 2 && !S.lobby && g.canvas.checkVisibility()) S.lobby = performance.now(); else g.__n = g.__n || 1; });
      // (and what's sent to the chip, or asked of it, in the middle of drawing a frame of anybody else's canvas: a big picture, a shader's first use. [when, what])
      let frame = 0; const R = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => R((t) => { frame++; try { f(t); } finally { frame--; } }); S.mid = []; const mid = (g, what) => { if (frame && !(g.canvas.dataset && g.canvas.dataset.hero)) S.mid.push([Math.round(performance.now()), what]); };
      wrap('texSubImage2D', (g, a) => { const q = a[a.length - 1], w = a.length > 7 ? a[4] : q && q.width, h = a.length > 7 ? a[5] : q && q.height; if (w * h > 60000) mid(g, `a ${w}x${h} picture`); }); wrap('getProgramInfoLog', (g) => mid(g, 'a shader'));
      const look = () => { const h = window.ronnieHero, now = performance.now(); if (h && !S.made) S.made = now; if (drawn > 5 && !S.up && ++seen > 2) S.up = now; if (h && h.trayScreen().length > 5 && h.trayScreen().every(f => f.free)) S.fed = now; else requestAnimationFrame(look); }; requestAnimationFrame(look); });
    const names = await profile(p); await p.goto('http://game.local/index.html', { timeout: 240000 });
    const there = await p.waitForFunction(() => window.__stops.fed, null, { timeout: 60000, polling: 250 }).then(() => true, () => false); await p.waitForTimeout(500);
    const r = await p.evaluate(() => window.__stops), slow = Math.max(1, r.sum / 60), L = ours(r, r.from);
    console.log(`  title: ${told(L)} (limit ${Math.round(TITLE * slow)})${rest(L)}; he's on the screen at ${(r.up / 1000).toFixed(1)} s (made at ${(r.made / 1000).toFixed(1)}), his food at ${(r.fed / 1000).toFixed(1)} s; the sum took ${Math.round(r.sum)} ms`);
    // (then PLAY, as quick as anybody: nothing stops the lobby dead as whoever's in it turns up, their body put together and their first picture drawn; js/lobby3d.js)
    const from = await p.evaluate(() => { const t = performance.now(); document.querySelector('.playbtn').click(); return t; }), who = await p.waitForFunction(() => window.__stops.lobby, null, { timeout: 60000, polling: 100 }).then(() => true, () => false), at = await p.evaluate(() => window.__stops.lobby || performance.now()); await p.waitForTimeout(1500);
    const M = ours(await p.evaluate(() => window.__stops), from - 5); console.log(`  the lobby: ${told(M, from)} (limit ${Math.round(TITLE * slow)})${rest(M)}; somebody there ${((at - from) / 1000).toFixed(1)} s after PLAY`);
    await names([...L.slice(0, 4), ...M.slice(0, 4)].map(x => [x.t, x.d]));
    const mid = (await p.evaluate(() => window.__stops.mid)).filter(x => x[0] >= from).map(x => x[1]), sum = [...new Set(mid)].map(x => `${mid.filter(y => y === x).length} x ${x}`).join(', '); console.log(`  the lobby: sent to the chip in the middle of a frame: ${sum || 'nothing big'}`);
    C.ok(who, 'the lobby: nobody ever turned up in it'); C.ok(!mid.length, `the lobby: sent to the chip in the middle of a frame, so the page stands still as somebody turns up: ${sum} (js/lobby3d.js ahead1: their skin, their shaders and one dot of them go first)`);
    C.ok(!M.length || M[0].own <= TITLE * slow, `the lobby: the page was busy for ${M[0] && M[0].own} ms in one go, ${M[0] && Math.round(M[0].t - from)} ms after PLAY (${M[0] && M[0].who}): over ${Math.round(TITLE * slow)}`);
    C.ok(there, `title: Ronnie or the food round him never came (he: ${Math.round(r.up)} ms)`);
    C.ok(!L.length || L[0].own <= TITLE * slow, `title: the page was busy for ${L[0] && L[0].own} ms in one go, ${L[0] && L[0].t} ms in (${L[0] && L[0].who}): over ${Math.round(TITLE * slow)}. Whatever takes that long needs a turn in the middle, and nothing's to be drawn before its shader's ready (ronnieHero.js standIns, roomlight.js onChip)`);
    C.ok(!p.errors.length, `title: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}

export default async function () {
  const C = checker('loadstops'), b = await launch();
  try {
    if (PLACES.includes('title')) await title(b, C);
    for (const run of PLACES.join() === 'title' ? [] : [...PLACES.filter(p => p !== 'title'), 'tidy']) { const tidy = run === 'tidy', place = tidy ? 'restaurant' : run;      // (tidy: one more load with the memory tidy-up, every 2 s in the game, run every 20 ms, so it always lands between two pictures: only the last checks)
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        if (tidy) await p.addInitScript(() => { const si = window.setInterval; window.setInterval = (f, t, ...a) => si(f, t === 2000 ? 20 : t, ...a); });
        await p.addInitScript(() => {
          const S = window.__stops = { list: [], sum: 0 }; let step; const t = performance.now(); let a = 1; for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); S.a = a; S.sum = performance.now() - t; S.from = performance.now();
          new PerformanceObserver(l => { for (const e of l.getEntries()) S.list.push([Math.round(e.startTime), Math.round(e.duration), step || '']); }).observe({ type: 'longtask', buffered: true });
          // (a picture sent after its canvas was emptied goes up blank)
          const P = WebGL2RenderingContext.prototype, sub = P.texSubImage2D; S.blank = 0; P.texSubImage2D = function (...a) { const c = a[a.length - 1]; if (c instanceof HTMLCanvasElement && !(c.width && c.height)) S.blank++; return sub.apply(this, a); };
          Object.defineProperty(window, '__crashStep', { get: () => step, set(v) { step = v; if (v === 'loading: place' && !S.place) S.place = performance.now(); } }); });
        const names = await profile(p);
        await p.goto(`http://game.local/index.html?go=1&place=${place}&mode=roam`, { timeout: 240000 });
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000, polling: 250 });
        const r = await p.evaluate(() => new Promise(res => setTimeout(() => res({ ...window.__stops, end: performance.now(), first: (performance.getEntriesByName('first: start')[0] || {}).startTime || 1e9 }), 100)));
        const slow = Math.max(1, r.sum / 60), top = (f) => r.list.filter(x => x[0] + x[1] > r.place && f(x[0])).sort((x, y) => y[1] - x[1]), built = top(t => t < r.first), drawn = top(t => t >= r.first);
        console.log(`  ${run}: longest stops making it ${built.slice(0, 4).map(x => x[1]).join(', ')} ms (limit ${Math.round(LIMIT * slow)}), first drawing it ${drawn.slice(0, 4).map(x => x[1]).join(', ')} ms (limit ${Math.round(DRAW * slow)}); playable at ${(r.end / 1000).toFixed(1)} s; the sum took ${Math.round(r.sum)} ms`);
        await names([...built.slice(0, 4), ...drawn.slice(0, 2)]);
        C.ok(r.place > 0, `${place}: never got to building the place, so nothing was measured`);
        if (!tidy) for (const [what, L, max] of [['making it', built, LIMIT * slow], ['first drawing it', drawn, DRAW * slow]])
          C.ok(!L.length || L[0][1] <= max, `${place}: ${what}, the page stopped for ${L[0] && L[0][1]} ms in one go ("${L[0] && L[0][2]}", ${L[0] && L[0][0]} ms in): over ${Math.round(max)}. Whatever takes that long needs a turn in the middle: if (late()) await breath();`);
        C.ok(!r.blank, `${place}: ${r.blank} pictures sent to the graphics chip after their canvas was emptied: they'd be blank (main.js G.sending: nothing's let go of till everything's sent)`);
        const glow = await p.evaluate(async () => { const u = performance.getEntriesByType('resource').map(e => e.name).find(n => /js\/quality\.js/.test(n)), q = await import(u); return { on: q.bloomOn(), tier: q.quality.tier }; });
        C.ok(glow.on || !/ultra|high/.test(glow.tier), `${place}: the glow was turned off while loading (${JSON.stringify(glow)}): something left a graphics error behind`);
        C.ok(!p.errors.length, `${place}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
