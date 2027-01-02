// EVERYTHING WITHIN 2.5 SECONDS (the owner, 2026-12-25: "I want everything to happen instantly within 2.5 seconds at most"). One go round the whole game on an upright phone, by the real buttons, and a
// stopwatch on every change of screen: how long after the tap till it's really there, and the longest the page stood still on the way. Everything's been fetched before (what a 4G line adds is
// tests/pagepics.test.mjs's and tests/loading.test.mjs's), and the drawing itself is left out (software here: DRAW=1 leaves it in), so it's the game's own work that's timed. The limits go up with how slow this machine is
// (a fixed sum, as in loadstops), never down.
//   PLACE=pub  MODES=roam,imposter,snd   the games gone through there, each started, played SECS s, and restarted      LIMIT=2500 ms      STOP=700 ms (the longest stop)      WHO=n: name the scripts in the longest n stops      LOAD=1: what each loading of a game is spent on (its steps, how much of it the page was busy, and with what)
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { soloMenus, problems } from './lib/memsweep.mjs';
const PLACE = process.env.PLACE || 'pub', MODES = (process.env.MODES || 'roam,imposter').split(','), LIMIT = +(process.env.LIMIT || 2500), STOP = +(process.env.STOP || 700), WHO = +(process.env.WHO || 0), SECS = +(process.env.SECS || 4);

const inPage = ([draw, load]) => {
  let a = 1; for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); const t = performance.now(); for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); const W = window.__watch = { a, sum: performance.now() - t, stops: [], sc: [] };
  new PerformanceObserver(l => { for (const e of l.getEntries()) W.stops.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  if ((PerformanceObserver.supportedEntryTypes || []).includes('long-animation-frame')) new PerformanceObserver(l => { for (const e of l.getEntries()) for (const x of e.scripts || []) W.sc.push([x.startTime, x.duration, (x.sourceFunctionName || x.invoker || '?') + ' ' + String(x.sourceURL || '').split('/').pop().split('?')[0]]); }).observe({ type: 'long-animation-frame', buffered: true });
  if (!draw) { const G = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) G[k] = function () {}; }
  // the tap, then a look after every frame: there for two looks running, with no stop in between
  W.go = (tap, there, most) => new Promise((done) => { const t0 = performance.now(), ok = (0, eval)('(' + there + ')'); let first = 0, hits = 0, last = t0; (0, eval)(tap);
    const look = () => { const now = performance.now(); if (!first) first = now - t0; let y = false; try { y = ok(); } catch (e) {} hits = y && now - last < 400 ? hits + 1 : 0; last = now;
      if (hits >= 2 || now - t0 > most) return done({ t0, first: Math.round(first), took: Math.round(now - t0), late: hits < 2 }); (W.raf || requestAnimationFrame)(look); }; (W.raf || requestAnimationFrame)(look); });
  W.raf = window.requestAnimationFrame.bind(window);
  // (LOAD=1: the game's own steps as marks, and when a worker's been asked something and hasn't answered)
  if (load) { let v; Object.defineProperty(window, '__crashStep', { get: () => v, set(x) { if (x !== v) performance.mark('step: ' + x); v = x; } }); W.jobs = []; let out = 0, from = 0; const add = (n) => { const now = performance.now(); if (!out && n > 0) from = now; out = Math.max(0, out + n); if (!out && n < 0) W.jobs.push([from, now]); };
    const Was = window.Worker; window.Worker = class extends Was { constructor(...a) { super(...a); this.q = 0; super.addEventListener('message', () => { if (this.q > 0) { this.q--; add(-1); } }); } postMessage(...a) { this.q++; add(1); return super.postMessage(...a); } terminate() { if (this.q) add(-this.q); this.q = 0; return super.terminate(); } }; }
};
export default async function () {
  const C = checker('stopwatch'), b = await launch(), rows = [];
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(inPage, [!!process.env.DRAW, !!process.env.LOAD]); await p.goto('http://game.local/index.html', { timeout: 120000 });
    await p.waitForFunction(() => document.querySelector('.playbtn') && window.LobbyUI && (window.ronnieHero || 1) && document.readyState === 'complete', null, { timeout: 60000 }); await sleep(3500);
    const slow = Math.max(1, await p.evaluate(() => __watch.sum) / 60);
    const time = async (name, tap, there, most = 60000) => { const r = await p.evaluate(([t, o, m]) => __watch.go(t, o, m), [tap, there, most]); await sleep(150); const q = await p.evaluate((t) => ({ s: __watch.stops.filter(x => x[0] >= t - 5), sc: __watch.sc.filter(x => x[0] >= t - 5) }), r.t0), L = q.s.filter(x => x[0] < r.t0 + r.took + 100).sort((x, y) => y[1] - x[1]);
      const row = { name, took: r.took, first: r.first, stop: Math.round(L[0] ? L[0][1] : 0), late: r.late }; rows.push(row); console.log(`  ${name.padEnd(34)} ${String(row.took).padStart(6)} ms${r.late ? ' (NEVER)' : ''}   first frame ${row.first}   longest stop ${row.stop}`);
      for (const [t, d] of L.slice(0, WHO)) if (d > 150) console.log(`      ${Math.round(d)} ms at ${Math.round(t - r.t0)}: ${q.sc.filter(x => x[0] < t + d && x[0] + x[1] > t && x[1] > 20).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => `${Math.round(x[1])} ${x[2]}`).join(', ')}`);
      return row; };
    const act = (a) => `(() => { const b = document.querySelector('#lob [data-a="${a}"]'); if (b) b.click(); else { const [k, ...v] = '${a}'.split(':'); LobbyUI.act[k](...v); } })()`, up = (q) => `() => { const e = document.querySelector('${q}'); return e && e.checkVisibility(); }`, tap = (id) => `document.getElementById('${id}').click()`;
    // (LOAD=1) a loading, step by step, and what the page's own thread did in it
    const load = async (name, f) => { if (!process.env.LOAD) return f(); const cd = await p.context().newCDPSession(p); await cd.send('Profiler.enable'); await cd.send('Profiler.setSamplingInterval', { interval: 2000 }); await p.evaluate(() => { window.__m0 = performance.now(); }); await cd.send('Profiler.start'); const r = await f(); const { profile: P } = await cd.send('Profiler.stop'); await cd.detach();
      const M = await p.evaluate(() => performance.getEntriesByType('mark').filter(m => m.startTime >= __m0).map(m => [Math.round(m.startTime - __m0), m.name])), node = new Map(P.nodes.map(n => [n.id, n])), par = new Map(), self = new Map(), all = new Map(), nm = (n) => `${n.callFrame.functionName || 'anon'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`; for (const n of P.nodes) for (const c of n.children || []) par.set(c, n.id);
      P.samples.forEach((id, i) => { const w = P.timeDeltas[i] / 1000, me = nm(node.get(id)); self.set(me, (self.get(me) || 0) + w); const seen = new Set(); for (let k = id; k !== undefined; k = par.get(k)) { const q = nm(node.get(k)); if (!seen.has(q)) { seen.add(q); all.set(q, (all.get(q) || 0) + w); } } });
      const top = (m, n) => [...m].filter(x => !/^\((root|program|idle)/.test(x[0])).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => `${Math.round(x[1])} ${x[0]}`), of = (k) => Math.round(self.get(k) || [...self].filter(x => x[0].startsWith(k)).reduce((n, x) => n + x[1], 0)), whole = P.timeDeltas.reduce((n, x) => n + x, 0) / 1000;
      // (the page idle: how much of it with a worker busy; by step of the game)
      const mono = (await (async () => { const c = await p.context().newCDPSession(p); await c.send('Performance.enable'); const m = (await c.send('Performance.getMetrics')).metrics.find(m => m.name === 'Timestamp').value * 1000, n = await p.evaluate(() => performance.now()); await c.detach(); return m - n; })()), J = await p.evaluate(() => __watch.jobs), m0 = await p.evaluate(() => __m0), idle = [...node.values()].find(n => n.callFrame.functionName === '(idle)'), by = new Map(); let ts = P.startTime / 1000 - mono, wk = 0, j = 0;
      P.samples.forEach((id, i) => { const w = P.timeDeltas[i] / 1000; ts += w; let k = M.findLastIndex(q => q[0] + m0 <= ts), e = by.get(k) || { all: 0, idle: 0, work: 0 }; by.set(k, e); e.all += w; if (idle && id === idle.id) { e.idle += w; while (j < J.length && J[j][1] < ts) j++; if (j < J.length && J[j][0] <= ts) { wk += w; e.work += w; } } });
      // (and what the page did the moment each wait was over: that's who was waiting)
      const woke = new Map(), who = (id) => { const L = []; for (let k = id; k !== undefined; k = par.get(k)) { const n = node.get(k); if (n.callFrame.functionName && !/^\((root|program|idle|garb)/.test(n.callFrame.functionName)) L.push(nm(n)); } return L.length ? L.reverse().slice(0, 4).join(' > ') : ''; }; let run = 0;
      P.samples.forEach((id, i) => { const w = P.timeDeltas[i] / 1000; if (idle && id === idle.id) { run += w; return; } const k = run && who(id); if (k) { const e = woke.get(k) || [0, 0]; e[0] += run; e[1]++; woke.set(k, e); run = 0; } });
      console.log(`  WOKEN ${name}:`); for (const [k, [ms, n]] of [...woke].sort((x, y) => y[1][0] - x[1][0]).slice(0, 22)) console.log(`      woke ${Math.round(ms)} ms in ${n}: ${k}`);
      console.log(`  WAITS ${name}: ${Math.round(wk)} ms of its idle with a worker busy`); for (const [k, e] of [...by].sort((x, y) => x[0] - y[0])) if (e.all > 80) console.log(`      ${String(k < 0 ? 0 : M[k][0]).padStart(6)} ${k < 0 ? 'the menus' : M[k][1]}: ${Math.round(e.all)} ms, idle ${Math.round(e.idle)}, of it a worker ${Math.round(e.work)}`);
      console.log(`  LOAD ${name}: ${Math.round(whole)} ms, idle ${of('(idle)')}, the browser's own ${of('(program)')}, tidying ${of('(garbage')}`); let last = 0; for (const [t, n] of M) { if (t - last > 60) console.log(`      ${String(t).padStart(6)} (+${t - last}) ${n}`); last = t; } console.log('    itself:  ' + top(self, 22).join('\n             ')); console.log('    in all:  ' + top(all, 45).join('\n             ')); return r; };
    // the menus
    await load('PLAY to the lobby', async () => { await time('PLAY to the lobby', "document.querySelector('.playbtn').click()", up('#lob .pg.home')); await sleep(1200); });
    for (const [n, a, q] of [['GAMES', 'tab:games', '#lob .g2'], ['the LOCKER', 'tab:squad', '#lob .heads'], ['MATES', 'tab:room', '#lob .mt3'], ['SCORES', 'tab:scores', '#lob .sct'], ['PROFILE', 'go:pro', '#lob .pro'], ['the lobby again', 'tab:home', '#lob .pg.home'], ['the MAP', 'town', '#lob .town']]) { await time(n, act(a), up(q)); await sleep(500); }
    await p.evaluate(() => { const x = document.querySelector('#lob .town .rb, #lob .town [data-a="close"]'); if (x) x.click(); }); await sleep(300);
    // into a game, round it, restart it, and on to the next
    const playing = `() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on') && RS.director.running`;
    await p.evaluate(() => { try { LobbyUI.act.tab('home'); } catch (e) {} });
    await load('the first game', async () => { const menus = soloMenus(p, PLACE, MODES[0]); await p.waitForFunction(() => document.querySelector('#loadscreen.on') || window.RS, null, { timeout: 60000, polling: 'raf' }).catch(() => {}); await time(`the first game (${PLACE}, ${MODES[0]})`, '0', playing, 90000); await menus; }); await sleep(SECS * 1000);
    const paused = "() => document.body.classList.contains('paused')", back = `() => !document.body.classList.contains('paused') && RS.director.running`;
    for (const [i, m] of MODES.entries()) {
      if (i) { await time(`on to ${m}`, `RS.hostNewGame ? RS.hostNewGame('${m}') : RS.newGame('${m}')`, `() => RS.director.running && (RS.director.fullMode === '${m}' || RS.director.mode === '${m}')`); await sleep(SECS * 1000); }
      await time(`${m}: the pause menu`, tap('menu-btn'), paused); await sleep(300); await time(`${m}: RESTART ROUND`, tap('pause-restart'), back); await sleep(SECS * 1000);
      await time(`${m}: the pause menu again`, tap('menu-btn'), paused); await sleep(300); await load(`${m}: RESTART ROUND again`, () => time(`${m}: RESTART ROUND again`, tap('pause-restart'), back)); await sleep(1500); }
    await time('MAIN MENU', "__gameExit('title')", "() => { const s = document.querySelector('#start .screen.on'); return s && ['title', 'players'].includes(s.dataset.s) && !window.RS && !document.querySelector('#loadscreen.on'); }"); await sleep(2500);
    await load('the same game again', async () => { const menus = soloMenus(p, PLACE, MODES[0]); await p.waitForFunction(() => document.querySelector('#loadscreen.on') || window.RS, null, { timeout: 60000, polling: 'raf' }).catch(() => {}); await time('the same game again', '0', playing, 90000); await menus; }); await sleep(1500);
    await time('back to the lobby', "__gameExit('lobby')", "() => { const e = document.querySelector('#lob .pg.home'); return e && e.checkVisibility() && !window.RS && !document.querySelector('#loadscreen.on'); }");
    console.log(`  (this machine's ${slow.toFixed(1)} times slower than the sum's allowed for: the limits are ${Math.round(LIMIT * slow)} and ${Math.round(STOP * slow)} ms)`);
    for (const r of rows) { C.ok(!r.late, `${r.name}: it never came`); C.ok(r.took <= LIMIT * slow, `${r.name}: ${r.took} ms after the tap (at most ${Math.round(LIMIT * slow)})`); C.ok(r.stop <= STOP * slow, `${r.name}: the page stood still for ${r.stop} ms (at most ${Math.round(STOP * slow)})`); }
    const bad = problems(p); C.ok(!bad.length, bad.join(' | '));
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
