// EVERYTHING WITHIN 2.5 SECONDS (the owner, 2026-12-25: "I want everything to happen instantly within 2.5 seconds at most"). One go round the whole game on an upright phone, by the real buttons, and a
// stopwatch on every change of screen: how long after the tap till it's really there, and the longest the page stood still on the way. Everything's been fetched before (what a 4G line adds is
// tests/pagepics.test.mjs's and tests/loading.test.mjs's), and the drawing itself is left out (software here: DRAW=1 leaves it in), so it's the game's own work that's timed. The limits go up with how slow this machine is
// (a fixed sum, as in loadstops), never down.
//   PLACE=pub  MODES=roam,imposter,snd   the games gone through there, each started, played SECS s, and restarted      LIMIT=2500 ms      STOP=700 ms (the longest stop)      WHO=n: name the scripts in the longest n stops
import { launch, newPage, checker, sleep } from './lib/game.mjs';
import { soloMenus, problems } from './lib/memsweep.mjs';
const PLACE = process.env.PLACE || 'pub', MODES = (process.env.MODES || 'roam,imposter').split(','), LIMIT = +(process.env.LIMIT || 2500), STOP = +(process.env.STOP || 700), WHO = +(process.env.WHO || 0), SECS = +(process.env.SECS || 4);

const inPage = (draw) => {
  let a = 1; for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); const t = performance.now(); for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); const W = window.__watch = { a, sum: performance.now() - t, stops: [], sc: [] };
  new PerformanceObserver(l => { for (const e of l.getEntries()) W.stops.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  if ((PerformanceObserver.supportedEntryTypes || []).includes('long-animation-frame')) new PerformanceObserver(l => { for (const e of l.getEntries()) for (const x of e.scripts || []) W.sc.push([x.startTime, x.duration, (x.sourceFunctionName || x.invoker || '?') + ' ' + String(x.sourceURL || '').split('/').pop().split('?')[0]]); }).observe({ type: 'long-animation-frame', buffered: true });
  if (!draw) { const G = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) G[k] = function () {}; }
  // the tap, then a look after every frame: there for two looks running, with no stop in between
  W.go = (tap, there, most) => new Promise((done) => { const t0 = performance.now(), ok = (0, eval)('(' + there + ')'); let first = 0, hits = 0, last = t0; (0, eval)(tap);
    const look = () => { const now = performance.now(); if (!first) first = now - t0; let y = false; try { y = ok(); } catch (e) {} hits = y && now - last < 400 ? hits + 1 : 0; last = now;
      if (hits >= 2 || now - t0 > most) return done({ t0, first: Math.round(first), took: Math.round(now - t0), late: hits < 2 }); (W.raf || requestAnimationFrame)(look); }; (W.raf || requestAnimationFrame)(look); });
  W.raf = window.requestAnimationFrame.bind(window);
};
export default async function () {
  const C = checker('stopwatch'), b = await launch(), rows = [];
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(inPage, !!process.env.DRAW); await p.goto('http://game.local/index.html', { timeout: 120000 });
    await p.waitForFunction(() => document.querySelector('.playbtn') && window.LobbyUI && (window.ronnieHero || 1) && document.readyState === 'complete', null, { timeout: 60000 }); await sleep(3500);
    const slow = Math.max(1, await p.evaluate(() => __watch.sum) / 60);
    const time = async (name, tap, there, most = 60000) => { const r = await p.evaluate(([t, o, m]) => __watch.go(t, o, m), [tap, there, most]); await sleep(150); const q = await p.evaluate((t) => ({ s: __watch.stops.filter(x => x[0] >= t - 5), sc: __watch.sc.filter(x => x[0] >= t - 5) }), r.t0), L = q.s.filter(x => x[0] < r.t0 + r.took + 100).sort((x, y) => y[1] - x[1]);
      const row = { name, took: r.took, first: r.first, stop: Math.round(L[0] ? L[0][1] : 0), late: r.late }; rows.push(row); console.log(`  ${name.padEnd(34)} ${String(row.took).padStart(6)} ms${r.late ? ' (NEVER)' : ''}   first frame ${row.first}   longest stop ${row.stop}`);
      for (const [t, d] of L.slice(0, WHO)) if (d > 150) console.log(`      ${Math.round(d)} ms at ${Math.round(t - r.t0)}: ${q.sc.filter(x => x[0] < t + d && x[0] + x[1] > t && x[1] > 20).sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => `${Math.round(x[1])} ${x[2]}`).join(', ')}`);
      return row; };
    const act = (a) => `(() => { const b = document.querySelector('#lob [data-a="${a}"]'); if (b) b.click(); else { const [k, ...v] = '${a}'.split(':'); LobbyUI.act[k](...v); } })()`, up = (q) => `() => { const e = document.querySelector('${q}'); return e && e.checkVisibility(); }`, tap = (id) => `document.getElementById('${id}').click()`;
    // the menus
    await time('PLAY to the lobby', "document.querySelector('.playbtn').click()", up('#lob .pg.home')); await sleep(1200);
    for (const [n, a, q] of [['GAMES', 'tab:games', '#lob .g2'], ['the LOCKER', 'tab:squad', '#lob .heads'], ['MATES', 'tab:room', '#lob .pubs'], ['PROFILE', 'go:pro', '#lob .pro'], ['the lobby again', 'tab:home', '#lob .pg.home'], ['the MAP', 'town', '#lob .town']]) { await time(n, act(a), up(q)); await sleep(500); }
    await p.evaluate(() => { const x = document.querySelector('#lob .town .rb, #lob .town [data-a="close"]'); if (x) x.click(); }); await sleep(300);
    // into a game, round it, restart it, and on to the next
    const playing = `() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on') && RS.director.running`;
    await p.evaluate(() => { try { LobbyUI.act.tab('home'); } catch (e) {} });
    const menus = soloMenus(p, PLACE, MODES[0]); await p.waitForFunction(() => document.querySelector('#loadscreen.on') || window.RS, null, { timeout: 60000, polling: 'raf' }).catch(() => {}); await time(`the first game (${PLACE}, ${MODES[0]})`, '0', playing, 90000); await menus; await sleep(SECS * 1000);
    const paused = "() => document.body.classList.contains('paused')", back = `() => !document.body.classList.contains('paused') && RS.director.running`;
    for (const [i, m] of MODES.entries()) {
      if (i) { await time(`on to ${m}`, `RS.hostNewGame ? RS.hostNewGame('${m}') : RS.newGame('${m}')`, `() => RS.director.running && (RS.director.fullMode === '${m}' || RS.director.mode === '${m}')`); await sleep(SECS * 1000); }
      await time(`${m}: the pause menu`, tap('menu-btn'), paused); await sleep(300); await time(`${m}: RESTART ROUND`, tap('pause-restart'), back); await sleep(SECS * 1000);
      await time(`${m}: the pause menu again`, tap('menu-btn'), paused); await sleep(300); await time(`${m}: RESTART ROUND again`, tap('pause-restart'), back); await sleep(1500); }
    await time('MAIN MENU', "__gameExit('title')", "() => { const s = document.querySelector('#start .screen.on'); return s && ['title', 'players'].includes(s.dataset.s) && !window.RS && !document.querySelector('#loadscreen.on'); }"); await sleep(2500);
    { const menus = soloMenus(p, PLACE, MODES[0]); await p.waitForFunction(() => document.querySelector('#loadscreen.on') || window.RS, null, { timeout: 60000, polling: 'raf' }).catch(() => {}); await time('the same game again', '0', playing, 90000); await menus; await sleep(1500); }
    await time('back to the lobby', "__gameExit('lobby')", "() => { const e = document.querySelector('#lob .pg.home'); return e && e.checkVisibility() && !window.RS && !document.querySelector('#loadscreen.on'); }");
    console.log(`  (this machine's ${slow.toFixed(1)} times slower than the sum's allowed for: the limits are ${Math.round(LIMIT * slow)} and ${Math.round(STOP * slow)} ms)`);
    for (const r of rows) { C.ok(!r.late, `${r.name}: it never came`); C.ok(r.took <= LIMIT * slow, `${r.name}: ${r.took} ms after the tap (at most ${Math.round(LIMIT * slow)})`); C.ok(r.stop <= STOP * slow, `${r.name}: the page stood still for ${r.stop} ms (at most ${Math.round(STOP * slow)})`); }
    const bad = problems(p); C.ok(!bad.length, bad.join(' | '));
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
