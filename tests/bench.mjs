#!/usr/bin/env node
// THE BENCHMARK (docs/perf/README.md). Not part of `node run.mjs`: it takes a long time and wants the machine to itself.
//
//   node bench.mjs [parts...]            parts: assets load menu room scale net profile views (default: assets load menu room)
//   node bench.mjs report  a.json        the tables of a results file, as markdown
//   node bench.mjs compare a.json b.json what moved between two results files
//
//   N=3            runs of each load (cold and warm)          PLACES=pub,shop  MODES=roam,snd   only those
//   OUT=file.json  where the results go (default docs/perf/results/latest.json; parts are merged into it)
//   ITEMS=1        with the new item models on (sessionStorage rs_newitems)
//   DRAWLOAD=1     the loads with the draw calls really drawn (by default they're left out while loading: see below)
//   DSF=1          the phone's pixel ratio (1: quick, steadier numbers; 3: an iPhone's own)
//   WALK_S=20      seconds of the fixed walk                  NET=4g|wifi  a pretend network for the `net` part
//   RESUME=1       leave out what the results file already has   MAXMIN=9  start nothing new after so many minutes
//
// WHAT IT IS: headless Chromium drawing with SwiftShader (the graphics done on the CPU), a 390x844 touch screen that
// says it's an iPhone. Emulation, not a phone: load times are this machine's CPU, frame times are a software renderer's.
// Good for finding what's slow and for seeing a change move a number; not a phone's real figures.
// While a game LOADS the draw calls themselves are left out (everything else is done: downloads, the build, canvases,
// pictures and shapes sent, shaders compiled): the software graphics take about half a second a frame, a phone's chip a
// few ms, and they'd be most of the last part of every load. DRAWLOAD=1 puts them back.
//   playable   the loading screen has gone, the level, its collisions and its food are there and PLAY can be pressed
//   everyone   PLAY pressed that moment, and the last of the squad is standing in the level
//   settled    the last shader's built: nothing left to do in the background
//   cold   a browser that has never seen the game: nothing cached, no saved settings
//   warm   the same browser loading it again: the HTTP cache (the site's own cache headers) and its saved settings
//   the room parts use the game's FAKE PLAYERS (js/fakeplayers.js): simulated players inside the host's page, each with
//   its own connection to a LOCAL copy of server/worker.js. They are drawn as real players are, but they are not
//   separate phones running the game. Nothing here ever connects to the live server.
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { startBenchServer, sumLog } from './lib/benchserve.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const rd = (f) => fs.readFileSync(path.join(HERE, 'lib', f), 'utf8'), GLMEM = rd('glmem.js'), MM = rd('memmeter.js'), PROBE = rd('benchprobe.js'), AUTOPILOT = rd('autopilot.js');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const E = process.env, N = +(E.N || 3), DSF = +(E.DSF || 1), WALK = +(E.WALK_S || 20), CPU_S = +(E.CPU_S || 15), T_END = Date.now() + (+E.MAXMIN || 1e6) * 60000, ITEMS = E.ITEMS === '1';
const COMBOS = { pub: ['everyone', 'runpub', 'boss', 'snd', 'bulkoff', 'roam'], garden: ['bbq', 'boss', 'snd', 'roam'], shop: ['sweep', 'snd', 'roam'], restaurant: ['date', 'roam'] };
const ROOMS = [['pub', 'roam'], ['pub', 'snd'], ['pub', 'imposter'], ['shop', 'snd'], ['garden', 'prophunt']];
const NETS = { '4g': { latency: 70, downloadThroughput: 12e6 / 8, uploadThroughput: 3e6 / 8 }, wifi: { latency: 15, downloadThroughput: 50e6 / 8, uploadThroughput: 20e6 / 8 } };
const sleep = (t) => new Promise(r => setTimeout(r, t)), MBf = (n) => Math.round((n || 0) / 1048576), r1 = (n) => Math.round(n * 10) / 10;
const pct = (a, q) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const stat = (a) => a.length ? { n: a.length, avg: Math.round(a.reduce((x, y) => x + y, 0) / a.length), med: Math.round(pct(a, 0.5)), p95: Math.round(pct(a, 0.95)), min: Math.round(Math.min(...a)), max: Math.round(Math.max(...a)) } : { n: 0 };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const only = (k, v) => !E[k] || E[k].split(',').includes(v);

async function launch() { return chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--no-proxy-server', '--host-resolver-rules=MAP *.workers.dev ~NOTFOUND, MAP cdn.jsdelivr.net ~NOTFOUND', '--disable-features=BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,LocalNetworkAccessChecks'] }); }
async function newCtx(b, { ss = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: DSF, userAgent: IPHONE });
  await ctx.addInitScript((d) => { window.__bpNoDraw = d; }, E.DRAWLOAD !== '1'); await ctx.addInitScript({ content: GLMEM }); await ctx.addInitScript({ content: MM }); await ctx.addInitScript({ content: PROBE });
  await ctx.addInitScript((kv) => { try { for (const k in kv) sessionStorage.setItem(k, kv[k]); } catch (e) {} }, { rs_nowarm: '1', rs_nouname: '1', ...(ITEMS ? { rs_newitems: '1' } : {}), ...ss });
  return ctx;
}
async function newPage(ctx) { const p = await ctx.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push('pageerror: ' + String(e.message).slice(0, 200)));
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Failed to load resource|net::ERR|WebSocket connection/.test(t)) p.errors.push('console: ' + t.slice(0, 200)); }); return p; }

// ---- one game's loading, read off the page once its loading screen has gone
const readLoad = (p) => p.evaluate(() => { const B = window.__bp, M = {}, marks = performance.getEntriesByType('mark').filter(m => m.name.startsWith('rs:'));
  let go = 0; for (const m of marks) if (m.name === 'rs:go') go = m.startTime; for (const m of marks) if (m.startTime >= go) M[m.name.slice(3)] = Math.round(m.startTime - go);
  const ls = B.ls[B.ls.length - 1] || [0, 0], R = RS.renderer, nav = performance.getEntriesByType('navigation')[0], pf = document.getElementById('play-flat');
  return { go: Math.round(go), marks: M, lsOn: Math.round(ls[0] - go), playable: Math.round(ls[1] - go), fromOpen: Math.round(ls[1]),
    honest: { play: !!(pf && !pf.disabled), bodies: RS.physics && RS.physics.world ? RS.physics.world.bodies.length : -1, nav: !!(RS.room && RS.room.nav), chars: RS.bodySpace.chars().size ?? RS.bodySpace.chars().length, skinned: (() => { let n = 0; RS.scene.traverse(o => { if (o.isSkinnedMesh) n++; }); return n; })(), modelsIn: performance.getEntriesByType('resource').filter(r => /assets\/squad\/.*glb/.test(r.name) && r.responseEnd).length, meshes: (() => { let n = 0; RS.scene.traverse(o => { if (o.isMesh) n++; }); return n; })() },
    page: nav ? { ttfb: Math.round(nav.responseStart), dom: Math.round(nav.domContentLoadedEventEnd), load: Math.round(nav.loadEventEnd) } : null, title: Math.round(B.title), hero: Math.round(B.hero),
    long: B.long.slice(), gl: Object.fromEntries(Object.entries(B.gl).map(([k, v]) => [k, [v[0], Math.round(v[1])]])), mem: { ...R.info.memory, programs: R.info.programs.length }, px: R.getPixelRatio(), tier: window.__quality && window.__quality.tier,
    glPeak: window.__glmem ? { peak: window.__glmem.peak, tex: window.__glmem.peakTex, buf: window.__glmem.peakBuf, at: window.__glmem.peakAt, now: window.__glmem.tex + window.__glmem.buf } : null, heap: performance.memory ? performance.memory.usedJSHeapSize : 0 }; });
const longSum = (L, from, to) => { const a = L.filter(x => x[0] >= from && x[0] < to); return { n: a.length, ms: a.reduce((s, x) => s + x[1], 0), blocked: a.reduce((s, x) => s + Math.max(0, x[1] - 50), 0), worst: a.reduce((m, x) => Math.max(m, x[1]), 0) }; };
// waits for the loading screen of the game that's loading now to go, presses PLAY, waits for the shaders: -> the load
async function finishLoad(p, { settle = true } = {}) {
  const [n0, org] = await p.evaluate(() => [window.__bp.ls.filter(x => x[1]).length, performance.timeOrigin]).catch(() => [0, 0]);
  await p.waitForFunction(([n, o]) => window.__bp && window.__bp.ls.filter(x => x[1]).length > (performance.timeOrigin === o ? n : 0) && window.RS && performance.getEntriesByName('rs:shown').length, [n0, org], { timeout: 420000, polling: 100 });
  const L = await readLoad(p);
  await p.evaluate(() => { window.__bp.hook(); const b = document.getElementById('play-flat'); if (b && b.offsetParent) b.click(); });
  if (settle) { const ok = await p.waitForFunction(() => { const g = performance.getEntriesByName('rs:go').pop(), s = performance.getEntriesByName('rs:shaders').pop(); return s && (!g || s.startTime > g.startTime) && window.__shaderWarm; }, null, { timeout: 120000, polling: 250 }).then(() => true, () => false);
    const s = await p.evaluate(() => { const B = window.__bp, mine = B.chars.filter(x => x[0] >= (performance.getEntriesByName('rs:go').pop() || { startTime: 0 }).startTime), most = mine.reduce((m, x) => Math.max(m, x[1]), 0), full = mine.find(x => x[1] === most), go = (performance.getEntriesByName('rs:go').pop() || { startTime: 0 }).startTime, m = (k) => { const e = performance.getEntriesByName('rs:' + k).pop(); return e && e.startTime >= go ? Math.round(e.startTime - go) : null; };
      return { everyone: full ? Math.round(full[0] - go) : null, people: most, upload0: m('upload0'), upload: m('upload'), shaders0: m('shaders0'), shaders: m('shaders'), long: B.long.slice(), gl: Object.fromEntries(Object.entries(B.gl).map(([k, v]) => [k, [v[0], Math.round(v[1])]])), programs: RS.renderer.info.programs.length, warm: window.__shaderWarm && { built: window.__shaderWarm.built, ms: window.__shaderWarm.ms } }; });
    L.settled = ok ? s.shaders : null; L.everyone = s.everyone; L.people = s.people; L.uploadMs = s.upload !== null && s.upload0 !== null ? s.upload - s.upload0 : null; L.shaderMs = s.shaders !== null && s.shaders0 !== null ? s.shaders - s.shaders0 : null; L.programs = s.programs; L.shaderWarm = s.warm; L.long = s.long; L.glAll = s.gl; }
  const t0 = L.go, tp = L.go + L.playable;
  L.longLoad = longSum(L.long, t0, tp); L.longAfter = longSum(L.long, tp, 1e12); L.longBoot = longSum(L.long, 0, t0); delete L.long;
  return L;
}
// the game as it stands: memory (after a collection), and the frame it draws
async function steady(p, cdp) {
  for (let k = 0; k < 2; k++) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await sleep(300); }
  const h = await cdp.send('Runtime.getHeapUsage').catch(() => ({}));
  const m = await p.evaluate(() => { const R = RS.renderer, mm = window.__mm ? window.__mm.now() : {}, g = window.__glmem || {}; let chars = 0, mixers = 0, meshes = 0, skinned = 0, lights = 0, shadowLights = 0;
    try { for (const c of RS.bodySpace.chars()) { chars++; if (c.rag && c.rag.clips) mixers += 2; } } catch (e) {}
    RS.scene.traverse(o => { if (o.isMesh) meshes++; if (o.isSkinnedMesh) skinned++; if (o.isLight) { lights++; if (o.castShadow) shadowLights++; } });
    return { geometries: R.info.memory.geometries, textures: R.info.memory.textures, programs: R.info.programs.length, gpuNow: (g.tex || 0) + (g.buf || 0), gpuTex: g.tex || 0, gpuBuf: g.buf || 0, gpuPeak: g.peak || 0, gpuPeakAt: g.peakAt || '', canvas: mm.cv || 0, canvasN: mm.cvN || 0, bitmaps: mm.bm || 0, audio: mm.au || 0, dom: mm.dom || 0, chars, mixers, meshes, skinned, lights, shadowLights, bodies: RS.physics && RS.physics.world ? RS.physics.world.bodies.length : -1, shadows: !!R.shadowMap.enabled, px: R.getPixelRatio(), players: RS.net && RS.net.connected ? RS.net.players.size + 1 : 0 }; });
  return { heapMB: MBf(h.usedSize), arraysMB: MBf(h.backingStorageSize), gpuMB: MBf(m.gpuNow), gpuTexMB: MBf(m.gpuTex), gpuBufMB: MBf(m.gpuBuf), gpuPeakMB: MBf(m.gpuPeak), gpuPeakAt: m.gpuPeakAt, canvasMB: MBf(m.canvas), canvasN: m.canvasN, bitmapsMB: MBf(m.bitmaps), audioMB: MBf(m.audio), ...Object.fromEntries(['geometries', 'textures', 'programs', 'dom', 'chars', 'mixers', 'meshes', 'skinned', 'lights', 'shadowLights', 'bodies', 'shadows', 'px', 'players'].map(k => [k, m[k]])) };
}
// (cpuWalk: the same with the draw calls left out: what the page itself does for a frame, with no graphics to wait for.
// The software graphics make every frame hundreds of ms here; on a phone the page's own share is what this shows)
const cpuWalk = (p, cdp) => walk(p, cdp, CPU_S, true);
// the fixed walk: the autopilot (seeded: the same route every run) just walking, for WALK seconds of real time
async function walk(p, cdp, secs = WALK, nodraw = false) {
  await p.evaluate(AUTOPILOT);
  // (Search & Destroy: past the gun picker and into the round, and nothing kills you while you're being measured)
  await p.evaluate(async () => { const s = window.RS && RS.director && RS.director.snd; if (!s || !s.H || window.__bpAlive) return; const nap = (t) => new Promise(r => setTimeout(r, t));
    s.startT = 0; for (let i = 0; i < 120 && s.phase !== 'buy' && s.phase !== 'live'; i++) await nap(250); try { s.closePicker(); } catch (e) {} if (s.phase === 'buy') s.H.ends = s.clock; window.__bpAlive = setInterval(() => { try { const me = s.mine(); if (me) me.hp = 1e6; } catch (e) {} }, 200); await nap(1500); });
  await cdp.send('Performance.enable').catch(() => {}); const m0 = await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] })), g0 = Date.now();
  await p.evaluate((nd) => { const B = window.__bp; B.hook(); B.frames = []; B.draws = []; B.tris = []; B.sdraws = []; B.stris = []; B.rend = []; B.busy = []; B.nodraw = nd; B.long0 = B.long.length; B.rec = true; window.__apStart(7, { eat: false, throwFood: false, emote: false, chat: false, punch: false, sprint: false }); }, nodraw);
  await sleep(secs * 1000);
  const r = await p.evaluate(() => { const B = window.__bp; B.rec = false; B.nodraw = false; window.__apStop && window.__apStop(); return { f: B.frames, d: B.draws, t: B.tris, sd: B.sdraws, st: B.stris, r: B.rend, b: B.busy, long: B.long.slice(B.long0), walks: window.__ap ? window.__ap.n.walks : 0 }; });
  const m1 = await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] })), wall = (Date.now() - g0) / 1000, met = (M, k) => (M.metrics.find(x => x.name === k) || { value: 0 }).value;
  const f = r.f.slice(2), tot = f.reduce((a, b) => a + b, 0), p99 = pct(f, 0.99);
  return { secs: r1(wall), frames: f.length, fps: f.length ? r1(1000 * f.length / tot) : 0, ms: f.length ? r1(tot / f.length) : 0, medMs: r1(pct(f, 0.5)), p95Ms: r1(pct(f, 0.95)), p99Ms: r1(p99), low1: p99 ? r1(1000 / p99) : 0, worstMs: Math.round(Math.max(0, ...f)),
    draws: stat(r.d.slice(2)), tris: stat(r.t.slice(2)), shadowDraws: stat(r.sd.slice(2)), shadowTris: stat(r.st.slice(2)), renderMs: r1(pct(r.r.slice(2), 0.5)), busyMs: r1(pct(r.b, 0.5)), busyP95: r1(pct(r.b, 0.95)), busyP99: r1(pct(r.b, 0.99)), busyMax: Math.round(Math.max(0, ...r.b)), over16Pct: r.b.length ? r1(100 * r.b.filter(x => x > 16.7).length / r.b.length) : 0, pageMs: r.f.length ? r1(1000 * (met(m1, 'TaskDuration') - met(m0, 'TaskDuration')) / r.f.length) : 0, longTasks: r.long.length, longMs: r.long.reduce((a, x) => a + x[1], 0), walks: r.walks,
    cpu: { task: r1(100 * (met(m1, 'TaskDuration') - met(m0, 'TaskDuration')) / wall), script: r1(100 * (met(m1, 'ScriptDuration') - met(m0, 'ScriptDuration')) / wall), layout: r1(100 * ((met(m1, 'LayoutDuration') - met(m0, 'LayoutDuration')) + (met(m1, 'RecalcStyleDuration') - met(m0, 'RecalcStyleDuration'))) / wall) } };
}
const brief = (L) => `playable ${L.playable}ms from the tap (${L.fromOpen} from the page), built ${L.marks.built - L.marks.build}ms, models ${L.marks.models}ms, everyone ${L.everyone} (${L.people}), settled ${L.settled}, long ${L.longLoad.n}/${L.longLoad.ms}ms`;

// ================================================================ parts
// ---- assets: what's in the repo, by kind (no browser)
function partAssets() {
  const walkDir = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walkDir(path.join(d, e.name)) : [path.join(d, e.name)]);
  const size = (f) => fs.statSync(f).size, gz = (f) => zlib.gzipSync(fs.readFileSync(f), { level: 6 }).length, out = { dirs: {}, js: {}, biggest: [] };
  const files = walkDir(path.join(ROOT, 'assets'));
  for (const f of files) { const rel = path.relative(path.join(ROOT, 'assets'), f), k = rel.includes(path.sep) ? rel.split(path.sep)[0] : '(top)', d = out.dirs[k] || (out.dirs[k] = { n: 0, kB: 0 }); d.n++; d.kB += size(f) / 1024; }
  for (const k in out.dirs) out.dirs[k].kB = Math.round(out.dirs[k].kB);
  out.biggest = files.map(f => [Math.round(size(f) / 1024), path.relative(ROOT, f)]).sort((a, b) => b[0] - a[0]).slice(0, 25);
  const js = walkDir(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')); let raw = 0, z = 0; const each = [];
  for (const f of js) { const a = size(f), b = gz(f); raw += a; z += b; each.push([Math.round(a / 1024), Math.round(b / 1024), path.relative(ROOT, f)]); }
  out.js = { files: js.length, rawKB: Math.round(raw / 1024), gzipKB: Math.round(z / 1024), biggest: each.sort((a, b) => b[0] - a[0]).slice(0, 12) };
  const ih = path.join(ROOT, 'index.html'); out.index = { rawKB: Math.round(size(ih) / 1024), gzipKB: Math.round(gz(ih) / 1024) };
  const th = path.join(HERE, 'node_modules/three/build/three.module.js'); if (fs.existsSync(th)) out.three = { rawKB: Math.round(size(th) / 1024), gzipKB: Math.round(gz(th) / 1024) };
  return out;
}
// ---- load: straight into each place and mode (a ?go link: the page and the game in one), cold then warm, N times
async function partLoad(S, out) {
  out.load = out.load || {};
  for (const place of Object.keys(COMBOS)) for (const mode of COMBOS[place]) {
    if (!only('PLACES', place) || !only('MODES', mode)) continue;
    const key = `${place}/${mode}`; if (E.RESUME && out.load[key] && out.load[key].sum && out.load[key].cold.length >= N) continue; if (Date.now() > T_END) { log('out of time before ' + key); return; }
    const rec = out.load[key] = { cold: [], warm: [] }, url = `${S.url}/index.html?go=1&place=${place}&mode=${mode}`;
    for (let i = 0; i < N; i++) {
      const b = await launch();      // (a new browser every time: nothing of the last run's compiled code or shaders)
      try { const ctx = await newCtx(b); let p = await newPage(ctx); S.take();
        await p.goto(url, { waitUntil: 'commit', timeout: 120000 }); const c = await finishLoad(p, {}); c.net = sumLog(S.take()); delete c.net.biggest; rec.cold.push(c);
        if (i === 0) { const cdp = await ctx.newCDPSession(p); await sleep(1500); rec.steady = await steady(p, cdp); rec.walk = await walk(p, cdp); rec.cpu = await cpuWalk(p, cdp); rec.requests = sumLog(S.log.concat([])); rec.errors = p.errors.slice(0, 5); await cdp.detach().catch(() => {}); }
        await p.close(); S.take(); p = await newPage(ctx);
        await p.goto(url, { waitUntil: 'commit', timeout: 120000 }); const w = await finishLoad(p, {}); w.net = sumLog(S.take()); delete w.net.biggest; rec.warm.push(w);
        log(`${key} #${i + 1}  cold: ${brief(c)} | warm: ${brief(w)}`); }
      catch (e) { log(`${key} #${i + 1} FAILED: ${String(e.message).slice(0, 200)}`); (rec.failed = rec.failed || []).push(String(e.message).slice(0, 200)); }
      finally { await b.close().catch(() => {}); }
    }
    const sum = (a) => ({ playable: stat(a.map(x => x.playable)), fromOpen: stat(a.map(x => x.fromOpen)), models: stat(a.map(x => x.marks.models)), build: stat(a.map(x => x.marks.built - x.marks.build)), frame1: stat(a.map(x => x.marks.frame1)), everyone: stat(a.filter(x => x.everyone).map(x => Math.max(x.everyone, x.playable))), settled: stat(a.filter(x => x.settled).map(x => x.settled)), upload: stat(a.filter(x => x.uploadMs !== null).map(x => x.uploadMs)), shaders: stat(a.filter(x => x.shaderMs !== null).map(x => x.shaderMs)), longLoadMs: stat(a.map(x => x.longLoad.ms)), longAfterMs: stat(a.filter(x => x.settled).map(x => x.longAfter.ms)), wireKB: stat(a.map(x => x.net.wireKB)), files: stat(a.map(x => x.net.files)) });
    rec.sum = { cold: sum(rec.cold), warm: sum(rec.warm) }; save(out);
  }
}
// title -> SOLO -> place -> game -> LET'S EAT, as a player taps through (tests/lib/memsweep.mjs soloMenus, without its waits)
const CARD = { roam0: 'roam', runpub1: 'runpub', runpub3: 'runpub', bulkoff: 'eatoff', bulkoff2: 'eatoff' };
async function tapThrough(p, place, mode) {
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => document.querySelector('.playbtn').click()); await sleep(500);
  await ev(() => document.querySelector('#pick-solo').click()); await sleep(500);
  await ev((pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(600);
  const card = CARD[mode] || mode;
  for (let k = 0; k < 4 && !(await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); return f && f.classList.contains('sel'); }, card)); k++) { await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); f && f.click(); }, card); await sleep(300); }
  await ev((m) => { const v = document.querySelector(`#mode-grid .mp-step [data-v="${m}"]`); if (v) v.click(); }, mode); await sleep(300);
  await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
  await ev(() => document.getElementById('go').click());
}
// ---- menu: the title screen (cold, warm), then through the menus into each place in turn on the same page (a map switch)
async function partMenu(S, out) {
  out.menu = { title: { cold: [], warm: [] }, first: [], switches: [] }; const tour = ['pub', 'garden', 'shop', 'restaurant', 'pub'].filter(p => only('PLACES', p));
  for (let i = 0; i < N; i++) { if (Date.now() > T_END) break; const b = await launch();
    try { const ctx = await newCtx(b); let p = await newPage(ctx); S.take();
      const title = async () => { await p.goto(`${S.url}/index.html`, { waitUntil: 'commit', timeout: 120000 }); await p.waitForFunction(() => window.__bp && window.__bp.title && (window.__bp.hero || document.querySelector('.herobox.nothree')), null, { timeout: 180000, polling: 100 });
        const t = await p.evaluate(() => ({ title: Math.round(window.__bp.title), hero: Math.round(window.__bp.hero), long: window.__bp.long.reduce((a, x) => a + x[1], 0) })); t.net = sumLog(S.take()); delete t.net.biggest; return t; };
      out.menu.title.cold.push(await title()); await p.close(); p = await newPage(ctx); out.menu.title.warm.push(await title());
      const cdp = await ctx.newCDPSession(p);
      for (let k = 0; k < tour.length; k++) { const place = tour[k], mode = 'roam';
        if (k) { await p.evaluate(() => window.__gameExit('title')); await p.waitForFunction(() => document.querySelector('.playbtn') && !document.getElementById('start').classList.contains('gone') && document.querySelector('#start .screen.on[data-s="title"]'), null, { timeout: 60000, polling: 200 }); await sleep(1500); }
        const org0 = await p.evaluate(() => performance.timeOrigin), why = k ? await p.evaluate((pl) => { const m = window.__memNet ? window.__memNet(false, pl) : {}; return { why: m.why, heap: m.heap, geo: m.geo, tex: m.tex, limbo: m.limbo, prog: m.prog }; }, place) : null; await tapThrough(p, place, mode); const L = await finishLoad(p); L.net = sumLog(S.take()); delete L.net.biggest; L.place = place; await sleep(1000); L.steady = await steady(p, cdp); await sleep(12000); L.steady2 = await steady(p, cdp);      // (straight away, and once the memory sweeps have had time)
L.reloaded = org0 !== null && org0 !== await p.evaluate(() => performance.timeOrigin); L.why = why;      // (the safety net started the page again: main.js __memNet, and what it said)
        await sleep(12000); L.steady2 = await steady(p, cdp); L.reloaded = await p.evaluate((o) => { const r = window.__bpOrg !== undefined ? false : o; window.__bpOrg = 1; return !!r; }, k);
        (k ? out.menu.switches : out.menu.first).push(L); log(`menu #${i + 1} ${k ? 'switch to' : 'first game'} ${place}: ${brief(L)}; heap ${L.steady.heapMB} then ${L.steady2.heapMB}MB, gpu ${L.steady.gpuMB} then ${L.steady2.gpuMB}MB (peak ${L.steady2.gpuPeakMB})${L.reloaded ? ' PAGE STARTED AGAIN: ' + JSON.stringify(why) : ''}`); }
      out.menu.errors = p.errors.slice(0, 5); }
    catch (e) { log(`menu #${i + 1} FAILED: ${String(e.message).slice(0, 300)}`); (out.menu.failed = out.menu.failed || []).push(String(e.message).slice(0, 300)); }
    finally { await b.close().catch(() => {}); } save(out); }
}
// ---- a room of `players` (you + fakes) on the local room server: its load, its frames, what goes over the network
async function oneRoom(S, host, place, mode, players) {
  const b = await launch(), SUB = { imposter: 'imposter', roam: 'roam' };
  try { const ctx = await newCtx(b, { ss: { rs_devmp_ok: '1' } }), p = await newPage(ctx), ev = (f, a) => p.evaluate(f, a), n = players - 1;
    await p.goto(`${S.url}/index.html?devmp=${n}&relay=${encodeURIComponent(host.url)}`, { waitUntil: 'commit', timeout: 120000 });
    await p.waitForFunction((k) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === k && [...m.net.players.values()].every(q => q.ready && q.char); }, n, { timeout: 240000, polling: 400 });
    const lobbyAt = await ev(() => Math.round(performance.now()));
    await ev(() => document.querySelector('#room-go').click()); await sleep(300);
    await ev((pl) => { document.querySelector(`.scene[data-id="${pl}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, place); await sleep(400);
    for (let k = 0; k < 4 && !(await ev((m) => { const f = document.querySelector(`.flip[data-id="${m}"]`); return f && f.classList.contains('sel'); }, mode)); k++) { await ev((m) => { const f = document.querySelector(`.flip[data-id="${m}"]`); f && f.click(); }, mode); await sleep(300); }
    if (SUB[mode]) await ev((m) => { const v = document.querySelector(`#mode-grid .mp-step [data-v="${m}"]`); v && v.click(); }, mode);
    await sleep(300); await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(400); await ev(() => document.getElementById('go').click());
    const L = await finishLoad(p); L.lobbyAt = lobbyAt; const cdp = await ctx.newCDPSession(p);
    await sleep(6000);      // (the fakes spread out, the round starts)
    const W = await walk(p, cdp);
    // (the network's counted while the draw calls are left out: every page sends as it draws, and at the software graphics'
    // 1 or 2 frames a second nobody sends what a phone does. usPerMsg is the server's own time a message)
    const st = host.stats, s0 = { in: st.in, out: st.out, bi: st.bytesIn, bo: st.bytesOut, ns: st.ns }, n0 = await ev(() => ({ bUp: RS.net.bUp, bDown: RS.net.bDown, nUp: RS.net.nUp, nDown: RS.net.nDown })), t0 = Date.now();
    const C = await cpuWalk(p, cdp), dt = (Date.now() - t0) / 1000, n1 = await ev(() => ({ bUp: RS.net.bUp, bDown: RS.net.bDown, nUp: RS.net.nUp, nDown: RS.net.nDown, rtt: Math.round(RS.net.rtt), players: RS.net.players.size + 1, mode: RS.director.fullMode }));
    const inN = st.in - s0.in, net = { secs: r1(dt), players: n1.players, mode: n1.mode, pingMs: n1.rtt,
      you: { upKBs: r1((n1.bUp - n0.bUp) / dt / 1024), upMsgs: Math.round((n1.nUp - n0.nUp) / dt), downKBs: r1((n1.bDown - n0.bDown) / dt / 1024), downMsgs: Math.round((n1.nDown - n0.nDown) / dt) },
      server: { inMsgs: Math.round(inN / dt), outMsgs: Math.round((st.out - s0.out) / dt), inKBs: r1((st.bytesIn - s0.bi) / dt / 1024), outKBs: r1((st.bytesOut - s0.bo) / dt / 1024), usPerMsg: inN ? r1(Number(st.ns - s0.ns) / inN / 1000) : 0 } };
    net.perPlayer = { upKBs: r1(net.server.inKBs / n1.players), upMsgs: Math.round(net.server.inMsgs / n1.players), downKBs: r1(net.server.outKBs / n1.players), downMsgs: Math.round(net.server.outMsgs / n1.players) };
    const sd = await steady(p, cdp); return { place, mode, players, load: L, walk: W, cpu: C, steady: sd, net, errors: p.errors.slice(0, 5) }; }
  finally { await b.close().catch(() => {}); }
}
async function withHost(f) { const { startRoomHost } = await import('./lib/roomhost.mjs'); const host = await startRoomHost(); try { return await f(host); } finally { await host.close().catch(() => {}); } }
async function partRoom(S, out) { out.room = out.room || {};
  await withHost(async (host) => { for (const [place, mode] of ROOMS) { if (!only('PLACES', place) || !only('MODES', mode)) continue; const key = `${place}/${mode}`; if (E.RESUME && out.room[key] && out.room[key].walk) continue; if (Date.now() > T_END) break;
    try { const r = out.room[key] = await oneRoom(S, host, place, mode, +(E.PLAYERS || 10)); log(`room ${key} x${r.players}: ${brief(r.load)} | ${r.walk.fps}fps 1%low ${r.walk.low1} ${r.walk.draws.med}dc ${r.walk.tris.med}tri | per player up ${r.net.perPlayer.upKBs}KB/s ${r.net.perPlayer.upMsgs}msg/s down ${r.net.perPlayer.downKBs}KB/s ${r.net.perPlayer.downMsgs}msg/s | heap ${r.steady.heapMB} gpu ${r.steady.gpuMB}`); }
    catch (e) { log(`room ${key} FAILED: ${String(e.message).slice(0, 300)}`); out.room[key] = { failed: String(e.message).slice(0, 300) }; } save(out); } });
}
// ---- scale: the same room (the pub, free roam) at 1, 2, 4, 6, 8, 10, 15 and 20 players
async function partScale(S, out) { out.scale = out.scale || {};
  await withHost(async (host) => { for (const n of (E.SIZES || '2,4,6,8,10,15,20').split(',').map(Number)) { if (E.RESUME && out.scale[n] && out.scale[n].walk) continue; if (Date.now() > T_END) break;
    try { const r = out.scale[n] = await oneRoom(S, host, E.SCALE_PLACE || 'pub', 'roam', n); log(`scale x${n}: ${r.walk.fps}fps (${r.walk.ms}ms, 1%low ${r.walk.low1}) ${r.walk.draws.med}dc ${r.walk.tris.med}tri | chars ${r.steady.chars} | heap ${r.steady.heapMB} gpu ${r.steady.gpuMB} | server out ${r.net.server.outKBs}KB/s ${r.net.server.outMsgs}msg/s`); }
    catch (e) { log(`scale x${n} FAILED: ${String(e.message).slice(0, 300)}`); out.scale[n] = { failed: String(e.message).slice(0, 300) }; } save(out); } });
}
// ---- net: a cold load of each place on a pretend network (Chromium's own throttle: SIMULATED, not a real phone network)
async function partNet(S, out) { const prof = E.NET || '4g', cond = NETS[prof]; out.net = out.net || {}; out.net[prof] = out.net[prof] || { cond: { mbitDown: cond.downloadThroughput * 8 / 1e6, mbitUp: cond.uploadThroughput * 8 / 1e6, latencyMs: cond.latency } };
  for (const place of Object.keys(COMBOS)) { if (!only('PLACES', place)) continue; const b = await launch();
    try { const ctx = await newCtx(b), p = await newPage(ctx), cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, ...cond }); S.take();
      await p.goto(`${S.url}/index.html?go=1&place=${place}&mode=roam`, { waitUntil: 'commit', timeout: 300000 }); const L = await finishLoad(p, { settle: false }); L.net = sumLog(S.take()); out.net[prof][place] = L; log(`net ${prof} ${place}: ${brief(L)}, ${L.net.wireKB}KB in ${L.net.files} files`); }
    catch (e) { log(`net ${place} FAILED: ${String(e.message).slice(0, 200)}`); out.net[prof][place] = { failed: String(e.message).slice(0, 200) }; }
    finally { await b.close().catch(() => {}); } save(out); }
}
function digest(profile) { const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map(n => [n.id, n])); profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (dt[i] || 0) / 1000));
  const fn = {}, file = {}; let total = 0, idle = 0;
  for (const [id, ms] of self) { const n = byId.get(id), cf = n.callFrame, f = (cf.url || '').split('/').pop().split('?')[0] || `(${cf.functionName || 'native'})`; if (/^\((idle|program)\)$/.test(cf.functionName)) { idle += ms; continue; } total += ms;
    const k = `${cf.functionName || '(anonymous)'} ${f}:${cf.lineNumber + 1}`; fn[k] = (fn[k] || 0) + ms; file[f] = (file[f] || 0) + ms; }
  // (inclusive: how long each of the game's own functions was somewhere on the stack)
  const kids = new Map(profile.nodes.map(n => [n.id, n.children || []])), incl = {}, key = (n) => `${n.callFrame.functionName || '(anonymous)'} ${(n.callFrame.url || '').split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`;
  const visit = (id, on) => { const n = byId.get(id), k = key(n), mine = n.callFrame.url && !on.has(k); if (mine) on.add(k); let t = /^\((idle|program)\)$/.test(n.callFrame.functionName) ? 0 : self.get(id) || 0; for (const c of kids.get(id)) t += visit(c, on); if (mine) { on.delete(k); incl[k] = (incl[k] || 0) + t; } return t; };
  visit(profile.nodes[0].id, new Set());
  const top = (o, n) => Object.entries(o).sort((a, c) => c[1] - a[1]).slice(0, n).map(([k, v]) => [Math.round(v), k]);
  return { busyMs: Math.round(total), idleMs: Math.round(idle), files: top(file, 25), functions: top(fn, 40), inclusive: top(incl, 90) }; }
// ---- views: the same looks round each place every run (Math.random seeded, so the food lands in the same spots): 12 of the
// level's own standing spots, 4 ways round at each. Draw calls and triangles don't depend on the machine or on where a
// walk happened to go: the steadiest numbers here for telling a change's cost
async function partViews(S, out) { out.views = out.views || {};
  for (const place of Object.keys(COMBOS)) { if (!only('PLACES', place)) continue; const b = await launch();
    try { const ctx = await newCtx(b); await ctx.addInitScript(() => { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
      const p = await newPage(ctx); await p.goto(`${S.url}/index.html?go=1&place=${place}&mode=roam`, { waitUntil: 'commit', timeout: 120000 }); await finishLoad(p); await sleep(3000);
      const r = await p.evaluate(() => { const B = window.__bp, R = RS.renderer, cam = new RS.THREE.PerspectiveCamera(70, 390 / 844, 0.05, 40), all = RS.room.tommySpots || [], sp = []; B.nodraw = true; R.setAnimationLoop(null); for (let i = 0; i < Math.min(12, all.length); i++) sp.push(all[Math.floor(i * all.length / Math.min(12, all.length))]);
        const v = []; for (const s of sp) for (let k = 0; k < 4; k++) { cam.position.set(s.x, 1.6 + (s.y || 0), s.z); cam.rotation.set(-0.1, k * Math.PI / 2, 0, 'YXZ'); cam.updateMatrixWorld(); R.render(RS.scene, cam); B.d = B.t = B.s = B.st = 0; const a = performance.now(); for (let j = 0; j < 5; j++) R.render(RS.scene, cam); v.push([(B.d || 0) / 5, Math.round((B.t || 0) / 5), (B.s || 0) / 5, Math.round((B.st || 0) / 5), (performance.now() - a) / 5]); } return v; });
      const col = (i) => stat(r.map(x => x[i])); out.views[place] = { views: r.length, draws: col(0), tris: col(1), shadowDraws: col(2), shadowTris: col(3), renderMs: r1(pct(r.map(x => x[4]), 0.5)) }; log(`views ${place}: ${r.length} looks, draws ${out.views[place].draws.med} (max ${out.views[place].draws.max}), triangles ${out.views[place].tris.med} (max ${out.views[place].tris.max}), render ${out.views[place].renderMs}ms`); }
    catch (e) { log(`views ${place} FAILED: ${String(e.message).slice(0, 200)}`); }
    finally { await b.close().catch(() => {}); } save(out); }
}
// ---- profile: where the main thread's time goes in a cold load of each place (V8's sampling profiler, 1 ms)
async function partProfile(S, out) { out.profile = out.profile || {};
  for (const place of Object.keys(COMBOS)) { if (!only('PLACES', place)) continue; const mode = (E.MODES || 'roam').split(',')[0], b = await launch();
    try { const ctx = await newCtx(b), p = await newPage(ctx), cdp = await ctx.newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
      await p.goto(`${S.url}/index.html?go=1&place=${place}&mode=${mode}`, { waitUntil: 'commit', timeout: 120000 }); const L = await finishLoad(p);
      const D = digest((await cdp.send('Profiler.stop')).profile);
      await cdp.send('Profiler.start'); const W = await cpuWalk(p, cdp), DW = digest((await cdp.send('Profiler.stop')).profile);      // (and the fixed walk, once it's loaded)
      out.profile[place] = { mode, note: 'self time, ms, on the main thread while the page loaded, then over the fixed walk with the draw calls left out (profiling slows it: compare shares, not totals)', playable: L.playable, ...D, walk: { frames: W.frames, busyMsPerFrame: W.busyMs, busyP99: W.busyP99, ...DW } };
      const { busyMs: total, files } = D;
      log(`profile ${place}: busy ${total}ms; ${files.slice(0, 6).map(x => x[1] + ' ' + x[0]).join(', ')} | walk ${DW.busyMs}ms: ${DW.functions.slice(0, 6).map(x => x[1] + ' ' + x[0]).join(', ')}`); }
    catch (e) { log(`profile ${place} FAILED: ${String(e.message).slice(0, 200)}`); }
    finally { await b.close().catch(() => {}); } save(out); }
}

// ================================================================ results
const OUT = path.resolve(E.OUT || path.join(ROOT, 'docs/perf/results/latest.json'));
function save(out) { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); }
function table(head, rows) { return `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rows.map(r => `| ${r.join(' | ')} |`).join('\n') + '\n'; }
const s1 = (ms) => ms === undefined || ms === null ? '-' : (ms / 1000).toFixed(1);
export function report(o) { let t = `Results: build ${o.meta.build}, ${o.meta.when}, N=${o.meta.N}, pixel ratio ${o.meta.DSF}, new items ${o.meta.items ? 'ON' : 'off'}; ${o.meta.what}\n\n`;
  if (o.load) { t += '### Straight into a game (a ?go link): seconds, median of N (worst)\n\n' + table(['place / mode', 'cold: playable', 'everyone there', 'settled', 'of which squad files', 'place build', 'warm: playable', 'everyone there', 'squad files', 'build', 'long tasks in load (ms)', 'after playable (ms)', 'cold download MB', 'files'],
      Object.entries(o.load).filter(([, r]) => r.sum).map(([k, r]) => { const c = r.sum.cold, w = r.sum.warm; return [k, `${s1(c.playable.med)} (${s1(c.playable.max)})`, s1(c.everyone.med), s1(c.settled.med), s1(c.models.med), s1(c.build.med), `${s1(w.playable.med)} (${s1(w.playable.max)})`, s1(w.everyone.med), s1(w.models.med), s1(w.build.med), c.longLoadMs.med, c.longAfterMs.med, r1(c.wireKB.med / 1024), c.files.med]; }));
    t += '\n### The game once loaded (the first cold run): memory, the scene, the fixed walk\n\n' + table(['place / mode', 'fps', 'frame ms (median / p95 / p99)', '1% low fps', 'page ms a frame, no drawing (median / p99)', 'of it renderer', 'draw calls (median / max)', 'of them shadows', 'triangles (median / max)', 'of them shadows', 'JS heap MB', 'GPU MB now / load peak', 'textures', 'geometries', 'shaders', 'characters', 'meshes', 'main thread busy %'],
      Object.entries(o.load).filter(([, r]) => r.walk).map(([k, r]) => { const w = r.walk, s = r.steady; return [k, w.fps, `${w.medMs} / ${w.p95Ms} / ${w.p99Ms}`, w.low1, r.cpu ? `${r.cpu.busyMs} / ${r.cpu.busyP99}` : '-', r.cpu ? r.cpu.renderMs : '-', `${w.draws.med} / ${w.draws.max}`, w.shadowDraws.med, `${w.tris.med} / ${w.tris.max}`, w.shadowTris.med, s.heapMB, `${s.gpuMB} / ${s.gpuPeakMB}`, s.textures, s.geometries, s.programs, s.chars, s.meshes, w.cpu.task]; })); }
  if (o.menu) { const m = o.menu, med = (a, f) => a.length ? Math.round(pct(a.map(f), 0.5)) : null;
    t += '\n### Through the menus (seconds, median)\n\n' + table(['step', 'time', 'notes'], [
      ['title screen, cold: PLAY button there', s1(med(m.title.cold, x => x.title)), `3D Ronnie on it at ${s1(med(m.title.cold, x => x.hero))}; ${r1(med(m.title.cold, x => x.net.wireKB) / 1024)}MB in ${med(m.title.cold, x => x.net.files)} files`],
      ['title screen, warm', s1(med(m.title.warm, x => x.title)), `3D Ronnie at ${s1(med(m.title.warm, x => x.hero))}`],
      ...['pub', 'garden', 'shop', 'restaurant'].map(pl => { const a = m.first.concat(m.switches).filter(x => x.place === pl && x !== undefined), f = m.first.filter(x => x.place === pl), sw = m.switches.filter(x => x.place === pl); return [`${pl}: tap to playable`, `${f.length ? 'first game ' + s1(med(f, x => x.playable)) : ''}${f.length && sw.length ? ', ' : ''}${sw.length ? 'as a map switch ' + s1(med(sw, x => x.playable)) : ''}`, a.length ? `build ${s1(med(a, x => x.marks.built - x.marks.build))}, heap after ${med(a, x => x.steady2.heapMB)}MB, GPU ${med(a, x => x.steady.gpuMB)}MB, 12 s later ${med(a, x => x.steady2.gpuMB)}MB${a.some(x => x.reloaded) ? '; the page started itself again' : ''}` : '']; })]); }
  if (o.room) t += '\n### Rooms (you + fake players, the local room server)\n\n' + table(['room', 'players', 'tap to playable s', 'fps', 'frame ms med / p99', '1% low', 'page ms a frame, no drawing (median / p99)', 'draw calls', 'triangles', 'characters', 'heap MB', 'GPU MB', 'each player up KB/s (msg/s)', 'each player down KB/s (msg/s)', 'server ms per message'],
    Object.entries(o.room).filter(([, r]) => r.walk).map(([k, r]) => [k, r.players, s1(r.load.playable), r.walk.fps, `${r.walk.medMs} / ${r.walk.p99Ms}`, r.walk.low1, r.cpu ? `${r.cpu.busyMs} / ${r.cpu.busyP99}` : '-', r.walk.draws.med, r.walk.tris.med, r.steady.chars, r.steady.heapMB, r.steady.gpuMB, `${r.net.perPlayer.upKBs} (${r.net.perPlayer.upMsgs})`, `${r.net.perPlayer.downKBs} (${r.net.perPlayer.downMsgs})`, r1(r.net.server.usPerMsg / 1000)]));
  if (o.scale) t += '\n### The pub, free roam, by room size\n\n' + table(['players', 'fps', 'frame ms med / p99', 'page ms a frame, no drawing (median / p99)', 'draw calls', 'triangles', 'characters', 'heap MB', 'GPU MB', 'server out KB/s', 'server out msg/s', 'each player down KB/s'],
    Object.entries(o.scale).filter(([, r]) => r.walk).map(([k, r]) => [k, r.walk.fps, `${r.walk.medMs} / ${r.walk.p99Ms}`, r.cpu ? `${r.cpu.busyMs} / ${r.cpu.busyP99}` : '-', r.walk.draws.med, r.walk.tris.med, r.steady.chars, r.steady.heapMB, r.steady.gpuMB, r.net.server.outKBs, r.net.server.outMsgs, r.net.perPlayer.downKBs]));
  if (o.views) t += '\n### The same looks round each place (seeded: comparable between runs)\n\n' + table(['place', 'looks', 'draw calls median / most', 'of them shadows', 'triangles median / most', 'of them shadows', 'page ms to draw one'], Object.entries(o.views).map(([k, v]) => [k, v.views, `${v.draws.med} / ${v.draws.max}`, v.shadowDraws.med, `${v.tris.med} / ${v.tris.max}`, v.shadowTris.med, v.renderMs]));
  if (o.net) for (const [k, v] of Object.entries(o.net)) t += `\n### A cold load on a pretend ${k} network (${v.cond.mbitDown} Mbit/s down, ${v.cond.latencyMs} ms): simulated\n\n` + table(['place', 'playable s', 'squad models s', 'download MB', 'files'], Object.entries(v).filter(([p, r]) => p !== 'cond' && r.playable).map(([p, r]) => [p, s1(r.playable), s1(r.marks.models), r1(r.net.wireKB / 1024), r.net.files]));
  return t; }
function compare(a, b) { const rows = []; for (const k of Object.keys(a.load || {})) { const x = a.load[k], y = (b.load || {})[k]; if (!x.sum || !y || !y.sum) continue; const d = (p, q) => `${p} -> ${q} (${p ? (q - p > 0 ? '+' : '') + Math.round(100 * (q - p) / p) + '%' : '-'})`;
    rows.push([k, d(x.sum.cold.playable.med, y.sum.cold.playable.med), d(x.sum.warm.playable.med, y.sum.warm.playable.med), d(x.sum.cold.wireKB.med, y.sum.cold.wireKB.med), x.walk && y.walk ? d(x.walk.medMs, y.walk.medMs) : '-', x.walk && y.walk ? d(x.walk.draws.med, y.walk.draws.med) : '-', x.steady && y.steady ? d(x.steady.gpuMB, y.steady.gpuMB) : '-', x.steady && y.steady ? d(x.steady.gpuPeakMB, y.steady.gpuPeakMB) : '-', x.steady && y.steady ? d(x.steady.heapMB, y.steady.heapMB) : '-']); }
  return `A: ${a.meta.build} items ${a.meta.items ? 'ON' : 'off'} (${a.meta.when})  B: ${b.meta.build} items ${b.meta.items ? 'ON' : 'off'} (${b.meta.when})\n\n` + table(['place / mode', 'cold playable ms', 'warm playable ms', 'cold download KB', 'frame ms (median)', 'draw calls', 'GPU MB', 'GPU load peak MB', 'heap MB'], rows); }

// ================================================================ main
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
export { launch, newCtx, newPage, finishLoad, steady, walk, tapThrough };
export async function run(parts, extra = {}) {
  let out = {}; try { if (fs.existsSync(OUT) && !extra.fresh) out = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch (e) {}
  const build = (fs.readFileSync(path.join(ROOT, 'js/menu.js'), 'utf8').match(/GAME_VERSION = '([^']+)'/) || [])[1];
  out.meta = { build, when: new Date().toISOString(), N, DSF, items: ITEMS, drawLoad: E.DRAWLOAD === '1', load1: +(await import('os')).loadavg()[0].toFixed(1), walkSecs: WALK, what: 'headless Chromium + SwiftShader (software graphics), 390x844 touch, iPhone user agent: EMULATION, not a phone', cpus: (await import('os')).cpus().length };
  const S = await startBenchServer();
  try { for (const part of parts) { log('---- ' + part);
      if (part === 'assets') { out.assets = partAssets(); save(out); } else if (part === 'load') await partLoad(S, out); else if (part === 'menu') await partMenu(S, out); else if (part === 'room') await partRoom(S, out);
      else if (part === 'scale') await partScale(S, out); else if (part === 'net') await partNet(S, out); else if (part === 'profile') await partProfile(S, out); else if (part === 'views') await partViews(S, out); else log('no such part: ' + part); } }
  finally { await S.close(); }
  save(out); return out;
}
if (isMain) { const a = process.argv.slice(2);
  if (a[0] === 'report') console.log(report(JSON.parse(fs.readFileSync(a[1], 'utf8'))));
  else if (a[0] === 'compare') console.log(compare(JSON.parse(fs.readFileSync(a[1], 'utf8')), JSON.parse(fs.readFileSync(a[2], 'utf8'))));
  else { await run(a.length ? a : ['assets', 'load', 'menu', 'room']); log('written: ' + OUT); process.exit(0); } }
