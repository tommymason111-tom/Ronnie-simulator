// THE GAME STAYS ON ITS PAGE (2.31.261, the owner: "When you press main menu it seems to refresh the page. I want it like an
// app or normal game, so it stays on the game the whole time"). Upright phone first. NR= picks the parts:
//   flow     on your own: the menus -> a game -> MAIN MENU -> another game -> PLAY AGAIN -> CHANGE (pick again) -> a
//            third game, and the phone's BACK (the pause menu opens and closes): the page never loads again
//            (beforeunload, pagehide and page loads counted), nothing left over (listeners, timers, page elements)
//   room     the same in a room (developer mode's test room: you host, 3 fake players): the lobby -> a game -> RETURN TO
//            LOBBY (still in the room, the same players) -> another game -> PLAY AGAIN -> a change of game (the READY
//            card) -> MAIN MENU (out of the room): the page never loads again
//   mem      memory stays flat: one page through 6 games (the pub's whole squad, Lidl and the Oysterfleet, by turns, out
//            to the title and back each time): after the garbage is collected, the JS heap, the graphics chip's shapes,
//            pictures and shaders, and the page's elements end where they were the round before, no old game, loading
//            screen or title Ronnie is held, and no picture a cache kept comes back blank
//   left     a quick look at the same (55 s): one game (SEQ=restaurant/roam, or a few: SEQ=pub/everyone,shop/roam) and out again
//            before its first-person arms and guns are all made: nothing holds it. If something does, it says what code
//   memroom  the same in the test room, 6 games through the lobby
//   net      the safety net (main.js __memNet, menu.js updateNow), forced (rs_memcap=1): picking a second game starts
//            the page again, hidden, behind the loading screen, which never goes away, and lands in that same game
//   netroom  the same for a host and a guest in a real room of two pages: each comes back into the room and the game
//   iphone   an iPhone gives no memory reading: the same place over and over plays 4 games on one page, straight back in, and starts
//            fresh before the fifth; another place starts it fresh at once (as it always has). BROWSER=webkit too
//   vr       the headset (VR=1): ENTER VR on the title, a game from the menus in the headset, MAIN MENU, and again
// Default (no NR): flow, mem, net. VR: vr.test.mjs (into a game from the headset and out again).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { launch, newPage, sleep, checker, vrSkip } from './lib/game.mjs';
import { soloMenus, testRoom, phonePage, problems, mark } from './lib/memsweep.mjs';
import { whoHolds, mark as markIt } from './lib/whoholds.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './lib/room.mjs';
const PARTS = (process.env.NR || 'flow,mem,net').split(',');
const TITLE = () => { const s = document.querySelector('#start .screen.on'); return !!(s && ['title', 'players'].includes(s.dataset.s) && !window.RS && !document.body.classList.contains('ready')); };      // ('players' is the new lobby's home, js/lobbyui.js: where a game lets you out)
const screen = (p) => p.evaluate(() => { const s = document.querySelector('#start .screen.on'); return s ? s.dataset.s : null; });

// every load of the page, and every unload, counted in this tab's own storage (which a reload keeps)
async function heldBy(p) { try { await markIt(p, 'window.__lastScene && window.__lastScene.deref()'); const w = (await whoHolds(p, 1)).out[0] || []; return w.filter(x => / @ js\//.test(x)).map(x => x.replace(/^.*? @ /, '')).join(' > ') || w.slice(-6).join(' > '); } catch (e) { return String(e.message).slice(0, 80); } }      // (the code on the shortest way from the page to it: tests/lib/whoholds.mjs)
async function counted(p) {
  await p.addInitScript(() => { if (window.top !== window) return;      // (the page itself: not a frame inside it (the headset's menu picture copies the page into one))
    const k = (n) => sessionStorage.setItem(n, String(+(sessionStorage.getItem(n) || 0) + 1));
    k('rs_t_loads'); addEventListener('beforeunload', () => k('rs_t_bu')); addEventListener('pagehide', () => k('rs_t_ph'));
    addEventListener('pagehide', () => { try { sessionStorage.setItem('rs_t_why', JSON.stringify({ need: window.__needReload || null, update: window.__updateReady || null, mem: window.__memLast || null, at: location.search, lost: !!window.__glLost })); } catch (e) {} }); });
}
const navs = (p) => p.evaluate(() => ({ loads: +sessionStorage.getItem('rs_t_loads') || 0, bu: +sessionStorage.getItem('rs_t_bu') || 0, ph: +sessionStorage.getItem('rs_t_ph') || 0, why: sessionStorage.getItem('rs_t_why') }));
const noNav = async (C, p, what) => { const n = await navs(p); C.ok(n.loads === 1 && !n.bu && !n.ph, `${what}: the page loaded again (loads ${n.loads}, beforeunload ${n.bu}, pagehide ${n.ph}; as it went: ${n.why})`); };
const toTitle = (p) => p.waitForFunction(TITLE, null, { timeout: 60000, polling: 250 });
const place = (p) => p.evaluate(() => window.RS && RS.room && RS.room.placeId).catch(() => null);
// what's left of the last game once it's gone: the page's hooks (js/lifetime.js), and whether its world is still held
const leftOver = (p) => p.evaluate(() => ({ live: window.__life.stats().live, scene: !!(window.__lastScene && window.__lastScene.deref()) }));
async function gc(p) { const c = await p.context().newCDPSession(p); for (let i = 0; i < 3; i++) { await c.send('HeapProfiler.collectGarbage'); await sleep(250); } await c.detach(); }
// the numbers after a collection (main.js __memNet also lets go of what the last game left and nothing holds)
async function memNow(p) {
  await p.evaluate(() => { window.__memNet(false); });      // (the place kept for the next game there, let go of first: main.js keepPlace. What's left is what mustn't grow)
  await gc(p); await sleep(300);
  return p.evaluate(() => { const n = window.__memNet(false); return { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), geo: n.geo, tex: n.tex, prog: n.prog, limbo: n.limbo, blank: n.blank,
    small: (() => { const s = [...new Set((window.__small || []).map(w => w.deref()).filter(Boolean))]; return { n: s.length, twice: s.length - new Set(s.map(i => i.src)).size, mb: +(s.reduce((t, i) => t + i.naturalWidth * i.naturalHeight * 4, 0) / 1e6).toFixed(2) }; })(),
    dom: document.getElementsByTagName('*').length, scene: !!(window.__lastScene && window.__lastScene.deref()), live: window.__life.stats().live,
    old: (window.__oldPics || []).filter(w => { const c = w.deref(); return c && c !== (window.ronnieHero && window.ronnieHero.canvas); }).length }; });
}
// from the place picker (CHANGE leaves you there) on to the game
async function fromPlace(p, pl, md) {
  const ev = (f, a) => p.evaluate(f, a);
  await ev((x) => { document.querySelector(`.scene[data-id="${x}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, pl); await sleep(600);
  for (let k = 0; k < 4 && !(await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); return f && f.classList.contains('sel'); }, md)); k++) { await ev((c) => { const f = document.querySelector(`.flip[data-id="${c}"]`); if (f) f.click(); }, md); await sleep(300); }
  await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
  await ev(() => document.getElementById('go').click());
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 });
  await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
  await ev(() => { const b = document.getElementById('play-flat'); if (b) b.click(); }); await sleep(1500);
}

async function flow(C) {
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p);
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1200);
    await p.keyboard.press('Shift');      // (a first touch: the page keeps a spare step in its history for the phone's BACK)
    // 1. the menus -> a game
    await soloMenus(p, 'pub', 'roam'); C.ok(await place(p) === 'pub', `the menus started ${await place(p)}, not the pub`);
    // the phone's BACK: the pause menu opens, and BACK again closes it
    await p.evaluate(() => history.back()); await sleep(900);
    C.ok(await p.evaluate(() => document.getElementById('pause').classList.contains('on')), "the phone's BACK didn't open the pause menu");
    await p.evaluate(() => history.back()); await sleep(900);
    C.ok(await p.evaluate(() => !document.getElementById('pause').classList.contains('on')), "the phone's BACK again didn't close the pause menu");
    await noNav(C, p, 'the first game and BACK');
    // 2. MAIN MENU (the pause menu): the title, on the same page, nothing of the game left on it
    await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(500);
    await p.evaluate(() => document.getElementById('pause-quit').click());
    const t1 = await toTitle(p).then(() => true, () => false); C.ok(t1, `MAIN MENU didn't come back to the title (screen ${await screen(p)})`);
    await sleep(1500); await gc(p);
    const lo = await leftOver(p); C.ok(!lo.live.listeners && !lo.live.timers && !lo.live.observers && !lo.live.nodes, `the game left hooks on the page: ${JSON.stringify(lo.live)}`);
    C.ok(!lo.scene, 'the last game is still held in memory (its world was never let go of)');
    C.ok(await p.evaluate(() => !document.querySelector('#loadscreen.on') && getComputedStyle(document.getElementById('start')).display !== 'none'), 'the title is covered (the loading screen, or the menus hidden)');
    C.ok(await p.evaluate(() => location.search === ''), 'the address still has the last game in it: ' + await p.evaluate(() => location.search));
    // 3. another game
    await soloMenus(p, 'shop', 'roam'); C.ok(await place(p) === 'shop', `the second game is ${await place(p)}, not Lidl`);
    // 4. PLAY AGAIN
    await p.evaluate(() => document.getElementById('over-again').click()); await sleep(2500);
    C.ok(await p.evaluate(() => !!(window.RS && RS.director && RS.director.running !== false && RS.room.placeId === 'shop')), 'PLAY AGAIN: no game running at Lidl');
    // 5. CHANGE (the PLAY panel's): back to picking, on the same page, then a third game from there
    await p.evaluate(() => document.getElementById('ui-change').click());
    const pk = await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'place' && !window.RS; }, null, { timeout: 60000 }).then(() => true, () => false);
    C.ok(pk, `CHANGE didn't come back to the place picker (screen ${await screen(p)})`);
    if (pk) { await fromPlace(p, 'garden', 'roam'); C.ok(await place(p) === 'garden', `after CHANGE the game is ${await place(p)}, not Lewis's`); }
    await noNav(C, p, 'menus -> game -> MAIN MENU -> another -> PLAY AGAIN -> CHANGE -> another');
    const bad = problems(p); C.ok(!bad.length, 'flow: ' + bad.join(' | '));
    await p.context().close();
  } finally { await b.close(); }
}

async function room(C, host) {
  const b = await launch();
  try {
    const p = await testRoom(b, host, 3); await counted(p);      // (counted from here: the test room's own first load is before it)
    await p.evaluate(() => { sessionStorage.setItem('rs_t_loads', '1'); });
    const code = await p.evaluate(() => ronnieMP.net.code);
    // 1. the lobby -> a game
    await pickGame(p, 'pub', 'roam'); await tapIn(p); C.ok(await place(p) === 'pub', `room: the first game is ${await place(p)}`);
    // 2. RETURN TO LOBBY (the end of a game's button): the lobby, still in the room, the same players
    await p.evaluate(() => document.getElementById('over-leave').click());
    const lob = await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS; }, null, { timeout: 60000 }).then(() => true, () => false);
    C.ok(lob, `RETURN TO LOBBY didn't come back to the lobby (screen ${await screen(p)})`);
    await sleep(2500);
    const st = await p.evaluate(() => ({ on: ronnieMP.net && ronnieMP.net.status, code: ronnieMP.net && ronnieMP.net.code, n: ronnieMP.net && ronnieMP.net.players.size, host: ronnieMP.net && ronnieMP.net.host }));
    C.ok(st.on === 'on' && st.code === code && st.n === 3 && st.host, `back in the lobby the room isn't as it was: ${JSON.stringify(st)} (room ${code}, 3 fake players, hosting)`);
    // 3. another game, 4. PLAY AGAIN (everyone), 5. a change of game (the READY card)
    await pickGame(p, 'shop', 'roam'); await tapIn(p); C.ok(await place(p) === 'shop', `room: the second game is ${await place(p)}`);
    await p.evaluate(() => document.getElementById('over-again').click()); await sleep(3000);
    const ready = await p.evaluate(() => { const g = document.querySelector('#rc-card .rc-go'); return !!g; });
    if (ready) { await p.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return !g || !g.disabled; }, null, { timeout: 40000 }).catch(() => {}); await p.evaluate(() => { const g = document.querySelector('#rc-card .rc-go'); if (g) g.click(); }); await sleep(2000); }
    C.ok(await p.evaluate(() => !!(window.RS && RS.room.placeId === 'shop')), 'room: PLAY AGAIN left Lidl');
    await p.evaluate(() => window.__rc.begin('sweep'));      // (Lidl's own game: the Supermarket Sweep)
    await p.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 40000, polling: 300 }).catch(() => {});
    await p.evaluate(() => { const g = document.querySelector('#rc-card .rc-go'); if (g) g.click(); else RS.newGame('sweep'); });
    const ch = await p.waitForFunction(() => window.RS && RS.director.fullMode === 'sweep', null, { timeout: 120000 }).then(() => true, () => false);
    C.ok(ch, 'room: the change of game never happened: ' + await p.evaluate(() => JSON.stringify({ card: (document.querySelector('#rc-card.on') || {}).innerText, mode: window.RS && RS.director && RS.director.fullMode, over: !!(window.RS && RS.G && RS.G.over), n: ronnieMP.net && ronnieMP.net.players.size, rc: !!window.__rc })).catch(e => String(e)));
    // 6. MAIN MENU from the pause menu: out of the room, the title
    p.on('dialog', d => d.accept().catch(() => {}));
    await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(500);
    await p.evaluate(() => { document.getElementById('pause-quit').click(); const d = document.querySelector('#lob-bring [data-b="me"]'); if (d) d.click(); });      // (the host's asked if the lobby comes too: JUST ME, on its own here)
    const t = await toTitle(p).then(() => true, () => false); C.ok(t, `room: MAIN MENU didn't come back to the title (screen ${await screen(p)})`);
    C.ok(await p.evaluate(() => !window.ronnieMP.net), 'room: MAIN MENU left you in the room');
    await noNav(C, p, 'room: lobby -> game -> lobby -> another -> PLAY AGAIN -> change -> MAIN MENU');
    const bad = problems(p); C.ok(!bad.length, 'room: ' + bad.join(' | '));
  } finally { await b.close(); }
}

// one page through 6 games: settled memory after each, judged against where it was after the first two
function judgeMem(C, label, rows) {
  for (const [i, r] of rows.entries()) { C.ok(!r.scene, `${label}: after game ${i + 1} the game is still held in memory${r.by ? ' by ' + r.by : ''}`); C.ok(!r.old, `${label}: after game ${i + 1}, ${r.old} canvas(es) of an earlier loading screen or title Ronnie are still held (loadart.js drop, ronnieHero.js HOOKS)`); C.ok(!r.live.listeners && !r.live.timers && !r.live.nodes, `${label}: after game ${i + 1} its hooks are still on the page: ${JSON.stringify(r.live)}`); }
  for (const [i, r] of rows.entries()) if (r.small) C.ok(!r.small.twice && r.small.mb <= 1.3, `${label}: after game ${i + 1} the loading pictures' small copies are ${r.small.n}, ${r.small.mb} MB, ${r.small.twice} of them a second one of the same (loadink.js near: one each, 1.28 MB for all nine)`);
  const z0 = rows[rows.length - 1]; C.ok(!z0 || !z0.blank, `${label}: ${z0 && z0.blank} picture(s) kept by a cache from an earlier game had nothing to send (memory.js revive: blank; the cache should make a new one, textures.js canvasGone)`);
  const z = rows[rows.length - 1], ai = Math.max(1, rows.findIndex((r, i) => i >= 1 && z && r.pl && r.pl === z.pl)), a = rows[ai]; if (!a || !z) return;      // (against the same place a round before)
  const d = { heap: z.heap - a.heap, geo: z.geo - a.geo, tex: z.tex - a.tex, prog: z.prog - a.prog, dom: z.dom - a.dom, limbo: z.limbo - a.limbo };
  const LIM = { heap: 40, geo: 40, tex: 20, prog: 12, dom: 40, limbo: 40 };
  // (shaders: the warm-up's own are kept for the page's life, and it learns up to 80 more kinds as games show them
  // (shaderwarm.js: 56 + 80), so short games in a room keep adding a few until they're all known: a ceiling, not growth)
  if (d.prog > LIM.prog && z.prog <= 150) d.prog = 0;
  for (const k of Object.keys(LIM)) C.ok(d[k] <= LIM[k], `${label}: ${k} grew by ${d[k]} from game ${ai + 1} to game ${rows.length} (limit ${LIM[k]}): ${rows.map(r => r[k]).join(' > ')}`);
  console.log(`  noreload ${label}: heap ${rows.map(r => r.heap).join('>')}MB, shapes ${rows.map(r => r.geo).join('>')}, pictures ${rows.map(r => r.tex).join('>')}, shaders ${rows.map(r => r.prog).join('>')}, elements ${rows.map(r => r.dom).join('>')}, the loading pictures' small copies ${rows.map(r => r.small ? r.small.mb : 0).join('>')}MB`);
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIX = ['pub/everyone', 'shop/roam', 'restaurant/roam', 'pub/everyone', 'shop/roam', 'restaurant/roam'];
async function mem(C, seq = SIX, label = 'mem (on your own)') {
  const b = await launch();
  try {
    const p = await phonePage(b); await counted(p);
    // (the same three weathers both times round, not rolled: each new one builds its own shaders, on any version, so six different skies climbed from 83 to 188 with nothing wrong, 2.31.548)
    const SKY3 = ['sunny', 'rain', 'night'], skyNext = (i) => p.evaluate((s) => { window.__skyWant = s; }, SKY3[i % 3]); await p.addInitScript((s) => { window.__skyWant = s; }, SKY3[0]);
    await p.route(/js\/skyroll\.js/, r => { const was = fs.readFileSync(path.join(ROOT, 'js/skyroll.js'), 'utf8'), now = was.replace(/export function rollSky\([^)]*\) \{/, '$& if (window.__skyWant) return window.__skyWant;'); C.ok(now !== was, 'mem: js/skyroll.js has changed: the weathers are not fixed'); return r.fulfill({ contentType: 'application/javascript', body: now }); });
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1500);
    const rows = [];      // (three places: a fourth would start a fresh page, main.js __memNet)
    // (each loading screen's people and each title Ronnie, noted as they go: none may still be held after the next game. Not the small soft copies, lsblur: loadink.js keeps those on purpose, `near`, one of each picture, nine for the screen's shape, 0.14 MB each at most, so there's something to show at once. Those are held to that: never two of one, never more than 1.3 MB)
    await p.evaluate(() => { const L = window.LoadArt, st = L.stop; window.__oldPics = []; window.__small = [];
      L.stop = function () { for (const c of document.querySelectorAll('#loadscreen .lsact canvas, #loadscreen .lsact img')) (c.classList.contains('lsblur') ? window.__small : window.__oldPics).push(new WeakRef(c)); return st.apply(this, arguments); }; });
    for (const [i, g] of seq.entries()) { const [pl, md] = g.split('/');
      // (the page started afresh: say why, not "undefined" from the lines below)
      if (!await p.evaluate(() => !!window.__oldPics)) { await noNav(C, p, `mem: before game ${i + 1}`); break; }
      await p.evaluate(() => { if (window.ronnieHero && window.ronnieHero.canvas) window.__oldPics.push(new WeakRef(window.ronnieHero.canvas)); });
      await soloMenus(p, pl, md); await p.evaluate(() => { for (let i = 0; i < 90; i++) RS.sim(1 / 30); }).catch(() => {}); await sleep(1500);
      C.ok(await place(p) === pl, `mem ${i + 1}: the menus started ${await place(p)}, not ${pl}`);
      await skyNext(i + 1); await p.evaluate(() => window.__gameExit('title')); await toTitle(p).catch(() => {}); await sleep(1500);
      rows.push({ ...(await memNow(p)), pl }); const r = rows[rows.length - 1];
      if (r.scene && !rows.some(x => x.by)) r.by = await heldBy(p); }
    judgeMem(C, label, rows); await noNav(C, p, `${label}: ${seq.length} game(s)`);
    const bad = problems(p); C.ok(!bad.length, 'mem: ' + bad.join(' | '));
  } finally { await b.close(); }
}
async function memRoom(C, host) {
  const b = await launch();
  try {
    const p = await testRoom(b, host, 3), rows = [], seq = ['pub/roam', 'shop/roam', 'pub/roam', 'shop/roam', 'pub/roam', 'shop/roam'];
    for (const [i, g] of seq.entries()) { const [pl, md] = g.split('/');
      await pickGame(p, pl, md); await tapIn(p); await sleep(2000);
      C.ok(await place(p) === pl, `memroom ${i + 1}: the game is ${await place(p)}, not ${pl}`);
      await p.evaluate(() => window.__gameExit('lobby'));
      await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS; }, null, { timeout: 60000 }).catch(() => {});
      await sleep(2500); rows.push(await memNow(p)); }
    judgeMem(C, 'memroom (a room of 4)', rows);
    C.ok(await p.evaluate(() => ronnieMP.net && ronnieMP.net.status === 'on' && ronnieMP.net.players.size === 3), 'memroom: the room fell apart');
    const bad = problems(p); C.ok(!bad.length, 'memroom: ' + bad.join(' | '));
  } finally { await b.close(); }
}

// THE SAFETY NET, forced: the loading screen is on from the first look at the new page until the game's built
const LS_WATCH = () => { document.addEventListener('DOMContentLoaded', () => {
  const rec = [], ls = document.getElementById('loadscreen'), boot = document.getElementById('boot');
  const look = () => { const on = !!ls && ls.classList.contains('on') && getComputedStyle(ls).display !== 'none' && getComputedStyle(ls).opacity !== '0';
    const title = !!boot && getComputedStyle(boot).visibility !== 'hidden' && !boot.classList.contains('done') && !on;
    if (window.RS && RS.director && !on) return false;      // (the game's up and the loading screen's gone: the end of it)
    rec.push(on ? 1 : title ? 2 : 0); sessionStorage.setItem('rs_t_ls' + sessionStorage.getItem('rs_t_loads'), rec.join('')); return rec.length < 6000; };
  look(); const t = setInterval(() => { if (!look()) clearInterval(t); }, 40); }); };
const lsTrace = (p, n) => p.evaluate((k) => sessionStorage.getItem('rs_t_ls' + k) || '', n);
async function net(C) {
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p); await p.addInitScript(LS_WATCH);
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1200);
    await p.evaluate(() => sessionStorage.setItem('rs_memcap', '1'));      // (one game a page)
    await soloMenus(p, 'pub', 'roam');
    await p.evaluate(() => window.__gameExit('title')); await toTitle(p); await sleep(1200);
    // the second game: picked, LET'S EAT, and the page starts again behind the loading screen
    await soloMenus(p, 'shop', 'roam').catch((e) => C.ok(false, 'net: the second game never got going: ' + String(e.message).slice(0, 200)));
    const n = await navs(p); C.ok(n.loads === 2, `net: the safety net should have started the page again once (loads ${n.loads})`);
    C.ok(await place(p) === 'shop', `net: after starting again it's ${await place(p)}, not the Lidl game picked`);
    C.ok(await p.evaluate(() => RS.director.fullMode === 'roam' || RS.director.mode === 'roam'), 'net: the mode picked was lost');
    const tr = await lsTrace(p, 2); C.ok(tr.length > 2 && !/[02]/.test(tr), `net: the loading screen wasn't up the whole time the page started again (${tr.slice(0, 80)}: 1 up, 0 down, 2 the first-load screen)`);
    C.ok(await p.evaluate(() => !sessionStorage.getItem('rs_seamless') && !window.__seamless), 'net: the hidden reload\'s note was never cleared');
    const bad = problems(p); C.ok(!bad.length, 'net: ' + bad.join(' | '));
  } finally { await b.close(); }
}
async function iphone(C) {
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p);
    await p.addInitScript(() => { Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5, configurable: true }); Object.defineProperty(performance, 'memory', { get: () => undefined, configurable: true }); });
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    const T = [], out = async () => { await p.evaluate(() => window.__gameExit('title')); await toTitle(p); await sleep(1200); };
    for (let g = 1; g <= 6; g++) {
      await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(800);
      const pl = g === 6 ? 'shop' : 'pub', t0 = Date.now(); await soloMenus(p, pl, 'roam'); const n = await navs(p), k = await p.evaluate(() => window.__placeKept || 0); T.push(`${pl} ${Date.now() - t0}ms, page ${n.loads}, kept ${k}`);
      C.ok(await place(p) === pl, `iphone: game ${g} is ${await place(p)}, not ${pl}`);
      C.ok(n.loads === (g < 5 ? 1 : g === 5 ? 2 : 3), `iphone: game ${g} (${pl}) is on the page's load ${n.loads} (${n.why})`); if (g > 1 && g < 5) C.ok(k === g - 1, `iphone: game ${g} didn't walk back into the kept pub (${k})`);
      if (g < 6) await out();
    }
    console.log('noreload iphone: ' + T.join(' | ')); const bad = problems(p); C.ok(!bad.length, 'iphone: ' + bad.join(' | '));
  } finally { await b.close(); }
}
// ...and in a real room of two pages: the guest's page starts again (back into the room, then the game), then the host's
// (back into the room, hosting again, and the game it picked starts for everyone)
async function netRoom(C, host) {
  const b = await launch();
  try {
    const H = await newPage(b, { width: 900, height: 560 }), G = await newPage(b, { width: 390, height: 844, mobile: true });
    for (const p of [H, G]) { await counted(p); await p.addInitScript(LS_WATCH); }
    await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'Hosty', 'tommy'); await joinRoom(G, code, 'Guesty', 'ronnie'); await sleep(1200); await readyUp(G); await sleep(400);
    await G.evaluate(() => sessionStorage.setItem('rs_memcap', '1'));
    await pickGame(H, 'pub', 'roam'); await tapIn(H); await tapIn(G);
    // the end of the game: back to the lobby, both
    for (const p of [H, G]) await p.evaluate(() => window.__gameExit('lobby'));
    for (const p of [H, G]) await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS; }, null, { timeout: 60000 }).catch(() => {});
    await sleep(1500); await readyUp(G); await sleep(600);
    // the next game: the guest's page starts again behind its loading screen, and comes back into the game
    await pickGame(H, 'shop', 'roam'); await tapIn(H);
    const g2 = await tapIn(G).then(() => true, () => false);
    C.ok(g2, 'netroom: the guest never came back into the game after its page started again');
    const ng = await navs(G); C.ok(ng.loads === 2, `netroom: the guest's page should have started again once (loads ${ng.loads})`);
    C.ok(await place(G) === 'shop', `netroom: the guest is at ${await place(G)}, not the host's Lidl`);
    C.ok(await G.evaluate(() => ronnieMP.net && ronnieMP.net.code) === code, 'netroom: the guest came back into a different room');
    await G.evaluate(() => sessionStorage.removeItem('rs_memcap'));      // (the guest's had its turn)
    const tg = await lsTrace(G, 2); C.ok(tg.length > 2 && !/[02]/.test(tg), `netroom: the guest's loading screen went away while its page started again (${tg.slice(0, 80)})`);
    // the host's turn: back to the lobby, and the next game it picks starts its page again first
    await H.evaluate(() => sessionStorage.setItem('rs_memcap', '1'));
    for (const p of [H, G]) await p.evaluate(() => window.__gameExit('lobby'));
    for (const p of [H, G]) await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS; }, null, { timeout: 60000 }).catch(() => {});
    await sleep(1500); await readyUp(G); await sleep(600);
    await pickGame(H, 'pub', 'roam');
    const h2 = await tapIn(H, 300000).then(() => true, () => false);
    C.ok(h2, 'netroom: the host never came back into its game after its page started again');
    const nh = await navs(H); C.ok(nh.loads === 2, `netroom: the host's page should have started again once (loads ${nh.loads})`);
    C.ok(await H.evaluate(() => !!(ronnieMP.net && ronnieMP.net.host && ronnieMP.net.code)) && await H.evaluate(() => ronnieMP.net.code) === code, 'netroom: the host came back without hosting the same room');
    const g3 = await tapIn(G).then(() => true, () => false);
    C.ok(g3 && await place(G) === 'pub', `netroom: the guest didn't follow the host's game (${await place(G)})`);
    const th = await lsTrace(H, 2); C.ok(th.length > 2 && !/[02]/.test(th), `netroom: the host's loading screen went away while its page started again (${th.slice(0, 80)})`);
    for (const [k, p] of [['host', H], ['guest', G]]) { const bad = problems(p); C.ok(!bad.length, `netroom ${k}: ` + bad.join(' | ')); }
  } finally { await b.close(); }
}

// the headset (an emulated Quest): ENTER VR on the title, a game picked from the menus carries on in the headset, MAIN
// MENU ends the VR session (as the reload did) and the title's Ronnie is back; then all of it again, on the same page
async function vr(C) {
  const b = await launch();
  try {
    const p = await newPage(b, { width: 700, height: 500, xr: true }); await counted(p);
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu && window.ronnieHero && window.ronnieHero.ready), null, { timeout: 120000 }); await sleep(1000);
    // (software drawing: the headset's picture drawn small)
    await p.evaluate(() => { const L = window.XRWebGLLayer; if (L) window.XRWebGLLayer = class extends L { constructor(s, gl, o = {}) { super(s, gl, { ...o, framebufferScaleFactor: 0.1 }); } }; });
    for (const [i, pl] of ['garden', 'shop'].entries()) {
      await p.evaluate(() => window.ronnieHero.enterVR());
      C.ok(await p.waitForFunction(() => window.ronnieHero && window.ronnieHero.inVR, null, { timeout: 30000 }).then(() => true, () => false), `vr ${i + 1}: the title's ENTER VR didn't get into the headset`);
      const ev = (f, a) => p.evaluate(f, a);
      await ev(() => document.querySelector('.playbtn').click()); await sleep(500);
      await ev(() => document.querySelector('#pick-solo').click()); await sleep(500);
      await ev((x) => { document.querySelector(`.scene[data-id="${x}"]`).click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }, pl); await sleep(600);
      for (let k = 0; k < 4 && !(await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); return f && f.classList.contains('sel'); })); k++) { await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); if (f) f.click(); }); await sleep(400); }
      await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
      await ev(() => document.getElementById('go').click());
      const inGame = await p.waitForFunction(() => window.RS && RS.room && RS.renderer.xr.isPresenting, null, { timeout: 240000 }).then(() => true, () => false);
      C.ok(inGame, `vr ${i + 1}: the game didn't carry on in the headset (${await p.evaluate(() => JSON.stringify({ rs: !!window.RS, xr: !!(window.RS && RS.renderer.xr.isPresenting) }))})`);
      C.ok(await place(p) === pl, `vr ${i + 1}: the game is ${await place(p)}, not ${pl}`);
      await sleep(3000);
      await p.evaluate(() => window.__gameExit('title'));
      const t = await toTitle(p).then(() => true, () => false); C.ok(t, `vr ${i + 1}: MAIN MENU didn't come back to the title (screen ${await screen(p)})`);
      const back = await p.waitForFunction(() => window.ronnieHero && window.ronnieHero.ready && !window.ronnieHero.inVR, null, { timeout: 60000 }).then(() => true, () => false);
      C.ok(back, `vr ${i + 1}: the title's Ronnie didn't come back after the game`);
      await sleep(1500);
    }
    await noNav(C, p, 'vr: two games from the headset');
    p.crashes = p.crashes.filter(c => !/motion-controllers/.test(c.s || ''));      // (the controllers' models come from a CDN the test machine can't reach)
    const bad = problems(p); C.ok(!bad.length, 'vr: ' + bad.join(' | '));
  } finally { await b.close(); }
}

export default async function () {
  const C = checker('noreload'); let host = null;
  try {
    if (PARTS.some(x => /room/.test(x))) host = await startRoomHost();
    for (const part of PARTS) {
      try {
        if (part === 'flow') await flow(C);
        else if (part === 'room') await room(C, host);
        else if (part === 'mem') await mem(C);
        else if (part === 'left') await mem(C, (process.env.SEQ || 'restaurant/roam').split(','), 'left');
        else if (part === 'memroom') await memRoom(C, host);
        else if (part === 'net') await net(C);
        else if (part === 'netroom') await netRoom(C, host);
        else if (part === 'iphone') await iphone(C);
        else if (part === 'vr') { if (!vrSkip('noreload vr')) await vr(C); }
        else C.ok(false, `NR=${part}: no such part (flow, room, mem, left, memroom, net, netroom, iphone, vr)`);
      } catch (e) { C.ok(false, `${part}: ${String(e.stack || e.message).slice(0, 400)}`); }
    }
  } finally { if (host) await host.close(); }
  return C.fails;
}
