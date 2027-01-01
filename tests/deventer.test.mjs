// INTO DEVELOPER MODE WITHOUT A RELOAD (2.31.341, the owner on his iPhone: "Sometimes going into developer mode freezes for
// a second and refreshes the page"). Picking a map in settings' DEVELOPER MODE loaded the whole page again (?go=1&place=..)
// and the dev panel's OPEN TEST ROOM did the same (?devmp=N). Now both happen on the page, like any other game. On an
// upright phone (390 x 844, touch), from each starting point:
//   menu   a fresh page: settings -> DEVELOPER MODE -> FATTY -> TEST GRID -> PLAY: developer mode, the page never loaded again
//   solo   after developer mode and then an ordinary solo game (which mustn't be developer mode), back to the title -> the pub
//   room   the dev panel's OPEN TEST ROOM (3 fake players, the local room server), a room game, MAIN MENU (out of the room)
//          -> developer mode again
// Each time: no page load, beforeunload or pagehide; the tap's own work stays short with the loading screen up in it (the
// "freeze"); reported: the time until the loading screen's drawn, the longest tasks round the tap and after PLAY (noisy on
// a busy test machine) and the JS heap's peak (SIMULATED: this Chromium's, not a real iPhone's). DE= picks the parts
// (default menu,solo,room)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame, tapIn } from './lib/room.mjs';
const PARTS = (process.env.DE || 'menu,solo,room').split(',');
const TAP_MS = +(process.env.TAP_MS || 500);      // (the tap's own work, the loading screen put up in it: a page load took seconds)

async function counted(p) {
  await p.addInitScript(() => { if (window.top !== window) return;
    const k = (n) => sessionStorage.setItem(n, String(+(sessionStorage.getItem(n) || 0) + 1));
    try { localStorage.setItem('rs_dev_nfake', '3'); } catch (e) {}      // (the test room: 3 fake players)
    k('rs_t_loads'); addEventListener('beforeunload', () => k('rs_t_bu')); addEventListener('pagehide', () => k('rs_t_ph'));
    addEventListener('pagehide', () => { try { sessionStorage.setItem('rs_t_why', JSON.stringify({ need: window.__needReload || null, update: window.__updateReady || null, mem: window.__memLast || null, nonav: window.__noNavCount || 0, at: location.search })); } catch (e) {} });
    // (the long tasks, each with when it started, and the heap's peak)
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
    // (Safari has no performance.memory: hidden from the game as on an iPhone, so main.js __memNet's safety net judges as it
    // does there (and not by this Chromium's heap before its garbage is collected); the test still reads it)
    const PM = Object.getOwnPropertyDescriptor(Performance.prototype, 'memory'); window.__heapNow = () => PM ? PM.get.call(performance).usedJSHeapSize : 0;
    if (PM) Object.defineProperty(Performance.prototype, 'memory', { get: () => undefined, configurable: true });
    window.__heapPk = 0; setInterval(() => { const m = { usedJSHeapSize: window.__heapNow() }; if (m && m.usedJSHeapSize > window.__heapPk) window.__heapPk = m.usedJSHeapSize; }, 150); });
}
const navs = (p) => p.evaluate(() => ({ loads: +sessionStorage.getItem('rs_t_loads') || 0, bu: +sessionStorage.getItem('rs_t_bu') || 0, ph: +sessionStorage.getItem('rs_t_ph') || 0, why: sessionStorage.getItem('rs_t_why') })).catch(() => ({ loads: -1 }));
const TITLE = () => { const s = document.querySelector('#start .screen.on'); return !!(s && ['title', 'players'].includes(s.dataset.s) && !document.body.classList.contains('ready') && !window.__gameOn); };      // ('players' is the new lobby's home, js/lobbyui.js: where a game lets you out)
const toTitle = (p) => p.waitForFunction(TITLE, null, { timeout: 90000, polling: 250 });

// settings cog -> DEVELOPER MODE -> the code -> a map; then on through the loading and PLAY into developer mode
async function enterDev(C, p, map, what) {
  const before = await navs(p);
  const t = await p.evaluate(async (m) => {
    const $ = (s) => document.querySelector(s), w = (ms) => new Promise(r => setTimeout(r, ms));
    $('#cog').click(); await w(150); $('#set-dev').click(); await w(150); $('#dev-pin').value = 'fatty'; $('#dev-go').click(); await w(300);
    window.__heapPk = 0; const t0 = performance.now(); window.__t0 = t0;
    $(`#dev-maps [data-map="${m}"]`).click();
    const tap = performance.now() - t0, onNow = !!document.querySelector('#loadscreen.on');
    // (until the loading screen's on and a frame of it is drawn)
    for (let i = 0; i < 100 && !document.querySelector('#loadscreen.on'); i++) await w(20);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { tap: Math.round(tap), ls: Math.round(performance.now() - t0), onNow };
  }, map).catch((e) => ({ err: String(e).slice(0, 120) }));
  await sleep(800);
  const mid = await navs(p);
  C.ok(!t.err && mid.loads === before.loads && !mid.bu && !mid.ph, `${what}: picking the map loaded the page again (loads ${before.loads} -> ${mid.loads}, before that: ${before.why}, beforeunload ${mid.bu}, pagehide ${mid.ph}${t.err ? ', ' + t.err : ''}; as it went: ${mid.why})`);
  if (t.err || mid.loads !== before.loads) return null;
  C.ok(t.onNow && t.tap < TAP_MS, `${what}: the tap took ${t.tap}ms (limit ${TAP_MS}) and the loading screen ${t.onNow ? 'was' : "wasn't"} up straight after it`);
  const ltTap = await p.evaluate(() => Math.max(0, ...window.__lt.filter(([s]) => s >= window.__t0 - 5 && s < window.__t0 + 400).map(([, d]) => d)));
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 });
  await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
  const loadPk = await p.evaluate(() => window.__heapPk);
  // (PLAY, and the game's first frame: the >_ DEV button must be on it, 2.31.351 ("sometimes the dev button doesn't show up
  // right away": it came 400ms after PLAY, once devmode.js was fetched). The frame after the tap is the game's first)
  const first = await p.evaluate(() => new Promise((res) => { window.__t1 = performance.now(); const b = document.getElementById('play-flat'); if (b) b.click();
    requestAnimationFrame(() => { const e = document.getElementById('dev-btn'), r = e && e.getBoundingClientRect(), c = e && getComputedStyle(e);
      res({ flat: document.body.classList.contains('flat'), btn: !!e, shown: !!(e && r.width > 10 && r.height > 10 && r.bottom <= innerHeight && r.top >= 0 && c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.5) }); }); }));
  C.ok(first.flat && first.btn && first.shown, `${what}: the >_ DEV button wasn't on the game's first frame: ${JSON.stringify(first)}`);
  const on = await p.waitForFunction(() => window.__devMode && document.getElementById('dev-btn'), null, { timeout: 30000 }).then(() => true, () => false);
  await sleep(2500);
  const r = await p.evaluate(() => ({ lt: Math.max(0, ...window.__lt.filter(([s]) => s >= window.__t1).map(([, d]) => d)), place: RS.room && RS.room.placeId, mode: RS.director.mode,
    card: document.body.classList.contains('devmode'), panel: !!document.getElementById('dev-panel'), heap: Math.round(window.__heapNow() / 1e6), search: location.search }));
  const after = await navs(p);
  C.ok(on && r.panel && r.card, `${what}: PLAY didn't open developer mode (its panel ${r.panel}, its card ${r.card})`);
  C.ok(after.loads === before.loads && !after.bu && !after.ph, `${what}: the page loaded again on the way into developer mode (loads ${before.loads} -> ${after.loads}; as it went: ${after.why})`);
  C.ok(r.place === map && /^roam/.test(r.mode), `${what}: developer mode's free roam isn't at ${map}: ${r.place} ${r.mode}`);
  console.log(`  ${what}: tap ${t.tap}ms, loading screen up ${t.ls}ms, longest task round the tap ${ltTap}ms, after PLAY ${r.lt}ms (the game's first frames: the same in any game); heap peak while loading ${Math.round(loadPk / 1e6)}MB, now ${r.heap}MB (SIMULATED: Chromium's heap, not an iPhone's)`);
  return { ...r, loadPk };
}
const leave = async (p, o) => { await p.evaluate((o) => window.__gameExit('title', o), o); await toTitle(p); await sleep(800); };

export default async function () {
  const C = checker('deventer'), b = await launch();
  let host = null;
  try {
    if (PARTS.includes('room')) host = await startRoomHost();
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await counted(p);
    await p.goto('http://game.local/index.html' + (host ? '?relay=' + encodeURIComponent(host.url) : ''), { timeout: 120000 });
    await p.waitForFunction(() => document.querySelector('.playbtn') && window.ronnieMenu && document.getElementById('cog'), null, { timeout: 120000 }); await sleep(1500);
    // from the menu (a fresh page)
    if (PARTS.includes('menu') || PARTS.includes('solo')) {
      await enterDev(C, p, 'grid', 'from the menu');
      if (PARTS.includes('solo')) {
        await leave(p);
        const off = await p.evaluate(() => ({ dev: sessionStorage.getItem('rs_dev'), card: document.body.classList.contains('devmode') }));
        C.ok(!off.dev && !off.card, `developer mode didn't end back on the title: ${JSON.stringify(off)}`);
        // an ordinary solo game after it is ordinary
        await p.evaluate(() => { document.querySelector('.playbtn').click(); }); await sleep(500);
        await p.evaluate(() => document.querySelector('#pick-solo').click()); await sleep(500);
        await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
        await p.evaluate(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
        await p.evaluate(() => document.getElementById('go').click());
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 });
        await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
        await p.evaluate(() => { const bt = document.getElementById('play-flat'); if (bt) bt.click(); }); await sleep(2500);
        const g = await p.evaluate(() => ({ dev: !!window.__devMode, pend: !!window.__devPending, btn: !!document.getElementById('dev-btn'), card: document.body.classList.contains('devmode'), place: RS.room && RS.room.placeId }));
        C.ok(!g.dev && !g.pend && !g.btn && !g.card && g.place !== 'grid', `the solo game after developer mode was still developer mode: ${JSON.stringify(g)}`);
        await leave(p);
        await enterDev(C, p, 'pub', 'from a solo game');
      }
    }
    // from a room: the dev panel's OPEN TEST ROOM (on the page now), a room game, MAIN MENU out of the room, and in again
    if (PARTS.includes('room')) {
      if (!(await p.evaluate(() => !!window.__devMode))) { if (!(await p.evaluate(TITLE))) await leave(p); await enterDev(C, p, 'grid', 'before the room'); }
      const before = await navs(p);
      await p.evaluate(() => { const bt = document.getElementById('dev-btn'), pn = document.getElementById('dev-panel'); if (pn && !pn.classList.contains('on')) bt.click(); });
      await sleep(300);
      await p.evaluate(() => { const t = document.querySelector('#dev-panel [data-tab="mp"]') || [...document.querySelectorAll('#dev-panel [data-tab]')].find(x => /MULTI/i.test(x.textContent)); if (t) t.click(); });
      await sleep(300);
      const clicked = await p.evaluate(() => { const r = document.querySelector('#dev-panel [data-mproom]'); if (r) r.click(); return !!r; });
      C.ok(clicked, "the dev panel's OPEN TEST ROOM button wasn't found");
      // (polled from here: a wait put in the page while the game's on is one of the game's timers, taken off as it ends: lifetime.js)
      let open = false; for (let k = 0; k < 180 && !open; k++) { await sleep(500); open = await p.evaluate(() => { const m = window.ronnieMP; return !!(m && m.net && m.net.status === 'on' && m.net.players.size >= 1 && document.querySelector('.screen.on[data-s="room"]')); }).catch(() => false); }
      const n1 = await navs(p);
      C.ok(open, "the dev panel's test room never opened: " + await p.evaluate(() => { const m = window.ronnieMP, s = document.querySelector('#start .screen.on'); return JSON.stringify({ screen: s && s.dataset.s, net: m && m.net ? [m.net.status, m.net.players.size] : null, gone: document.getElementById('start').classList.contains('gone'), dev: !!window.__devMode, st: (document.getElementById('mp-status') || {}).textContent }); }).catch(e => String(e).slice(0, 80)));
      C.ok(n1.loads === before.loads && !n1.bu && !n1.ph, `the dev panel's test room loaded the page again (loads ${before.loads} -> ${n1.loads})`);
      if (open) {
        await p.waitForFunction(() => { const m = window.ronnieMP; return m.net.players.size === 3 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 120000, polling: 500 }).catch(() => {});
        await pickGame(p, 'pub', 'roam');
        await tapIn(p).catch(() => {}); await sleep(1500);
        await leave(p, { leaveRoom: true });
        await enterDev(C, p, 'grid', 'from a room');
        const n2 = await navs(p);
        C.ok(n2.loads === 1, `the page loaded ${n2.loads} times in all`);
      }
    }
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); if (host) host.close(); }
  return C.fails;
}
