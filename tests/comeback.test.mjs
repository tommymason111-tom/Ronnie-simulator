// OUT OF SAFARI AND BACK (2.31.351, the owner on his iPhone: "Sometimes if you go out of the tab when going into dev mode and
// then come back in, it puts you in the same map but just in free roam. Fix this so you remain in the same mode or place").
// iOS Safari puts a page in the background away, and loads it again from its address when you come back (the tab's own
// storage can go with it). On an upright phone (390 x 844, touch), each part:
//   - out and back with no reload (the page hidden: visibilitychange, pagehide/pageshow as the back-forward cache does it):
//     the same game carries on (not started again, not another mode), and the page never loads again
//   - out and back with the page loaded again, mid-game and mid-load: it comes back in the same place AND mode
//   dev    developer mode, then a mode picked in it (the pub's EVERYONE): back in developer mode in that mode, even with
//          the tab's storage gone (SIMULATED: Safari losing it); mid-load: the test grid's dev free roam
//   solo   on your own, Lidl's SUPERMARKET SWEEP
//   room   the dev test room (3 fake players, the local room server), the host: free roam, then EVERYONE through the READY
//          card; loaded again mid-game and mid-load, back in the room in that game (the tab's storage kept: a room
//          comes back through it, menu.js markRoom)
// CB= picks the parts (default dev,solo,room)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { soloMenus, roomGame } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame, tapIn } from './lib/room.mjs';
const PARTS = (process.env.CB || 'dev,solo,room').split(',');

const counted = (p) => p.addInitScript(() => { if (window.top !== window) return; sessionStorage.setItem('rs_t_loads', String(+(sessionStorage.getItem('rs_t_loads') || 0) + 1)); });
const loads = (p) => p.evaluate(() => +sessionStorage.getItem('rs_t_loads') || 0);
const TITLE = () => { const s = document.querySelector('#start .screen.on'); return !!(s && ['title', 'players'].includes(s.dataset.s) && !document.body.classList.contains('ready') && !window.__gameOn); };      // ('players' is the new lobby's home, js/lobbyui.js: where a game lets you out)
const now = (p) => p.evaluate(() => ({ place: window.RS && RS.room && RS.room.placeId, mode: window.RS && RS.director && (RS.director.fullMode || RS.director.mode), dev: !!window.__devMode, at: location.search.replace(/&?(relay|u)=[^&]*/g, '') })).catch(e => ({ err: String(e).slice(0, 80) }));
// in, through the loading and PLAY, and running
async function inGame(p, timeout = 240000) {
  await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout, polling: 500 }).catch(async () => {
    throw new Error('never got into the game: ' + await p.evaluate(() => JSON.stringify({ at: location.search.slice(0, 120), screen: (document.querySelector('#start .screen.on') || {}).dataset, ls: !!document.querySelector('#loadscreen.on'), rs: !!window.RS })).catch(e => String(e).slice(0, 80))); });
  await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000, polling: 500 }).catch(() => {});
  await p.evaluate(() => { const b = document.getElementById('play-flat'); if (b && b.offsetParent) b.click(); });
  await p.waitForFunction(() => window.RS && RS.director && RS.director.running !== false && document.body.classList.contains('flat'), null, { timeout: 60000, polling: 500 }).catch(() => {});
  await sleep(2500);
}
// out of Safari and back with no reload: hidden (visibilitychange, pagehide as the back-forward cache keeps it), then shown
async function outAndBack(C, p, what) {
  const was = await now(p), n0 = await loads(p);
  await p.evaluate(() => { window.RS.__same = 1; const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); };
    set(true); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); });
  await sleep(1500);
  await p.evaluate(() => { const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); };
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); set(false); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(2500);
  const is = await now(p), same = await p.evaluate(() => !!(window.RS && RS.__same)).catch(() => false);
  C.ok(same && (await loads(p)) === n0 && is.place === was.place && is.mode === was.mode && is.dev === was.dev, `${what}: out of Safari and back (no reload) changed the game: ${JSON.stringify(was)} -> ${JSON.stringify(is)} (same game ${same})`);
}
// out of Safari, and Safari loads the page again from its address (lose: the tab's storage gone too, but this device's kept)
async function reloaded(p, lose) {
  if (lose) await p.evaluate(() => { const keep = ['rs_nowarm', 'rs_nouname', 'rs_t_loads']; for (const k of Object.keys(sessionStorage)) if (!keep.includes(k)) sessionStorage.removeItem(k); });
  await p.reload({ timeout: 120000, waitUntil: 'domcontentloaded' });
}
const expect = (C, got, want, what) => C.ok(!got.err && got.place === want.place && got.mode === want.mode && got.dev === !!want.dev, `${what}: came back as ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
const toTitle = async (p, o) => { await p.evaluate((o) => window.__gameExit('title', o), o); await p.waitForFunction(TITLE, null, { timeout: 90000, polling: 300 }); await sleep(800); };
async function devMap(p, map) { await p.evaluate(async (m) => { const $ = (s) => document.querySelector(s), w = (ms) => new Promise(r => setTimeout(r, ms));
  $('#cog').click(); await w(150); $('#set-dev').click(); await w(150); $('#dev-pin').value = 'fatty'; $('#dev-go').click(); await w(300); $(`#dev-maps [data-map="${m}"]`).click(); }, map); }
const openTitle = async (p, extra = '') => { await p.goto('http://game.local/index.html' + extra, { timeout: 120000 }); await p.waitForFunction(() => !!document.querySelector('.playbtn') && !!window.ronnieMenu && !!document.getElementById('cog'), null, { timeout: 120000, polling: 300 }); await sleep(1200); };

async function dev(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p);
  await openTitle(p);
  await devMap(p, 'pub'); await inGame(p);
  await p.evaluate(() => RS.newGame('everyone'));
  await p.waitForFunction(() => RS.director.fullMode === 'everyone' && RS.director.running !== false, null, { timeout: 60000, polling: 400 }).catch(() => {}); await sleep(1500);
  const want = { place: 'pub', mode: 'everyone', dev: true };
  expect(C, await now(p), want, 'developer mode, EVERYONE picked in it');
  await outAndBack(C, p, 'developer mode in EVERYONE');
  await reloaded(p, true); await inGame(p);
  expect(C, await now(p), want, 'developer mode in EVERYONE, the page loaded again mid-game (the tab\'s storage gone)');
  // mid-load: the test grid, loaded again while it loads
  await toTitle(p); await devMap(p, 'grid'); await sleep(1500);
  await reloaded(p, false); await inGame(p);
  expect(C, await now(p), { place: 'grid', mode: 'roam', dev: true }, 'developer mode, the page loaded again mid-load');
  C.ok(p.errors.length === 0, 'dev: page errors: ' + p.errors.slice(0, 3).join(' | '));
  await p.context().close();
}
async function solo(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p);
  await openTitle(p);
  await soloMenus(p, 'shop', 'sweep'); await inGame(p);
  const want = { place: 'shop', mode: 'sweep', dev: false };
  expect(C, await now(p), want, 'on your own');
  await outAndBack(C, p, 'on your own');
  await reloaded(p, false); await inGame(p);
  expect(C, await now(p), want, 'on your own, the page loaded again mid-game');
  // mid-load
  await toTitle(p);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => document.querySelector('.playbtn').click()); await sleep(500); await ev(() => document.querySelector('#pick-solo').click()); await sleep(500);
  await ev(() => { document.querySelector('.scene[data-id="shop"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
  await ev(() => { const f = document.querySelector('.flip[data-id="sweep"]'); if (f) f.click(); }); await sleep(300);
  await ev(() => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(600);
  await ev(() => document.getElementById('go').click()); await sleep(1500);
  await reloaded(p, false); await inGame(p);
  expect(C, await now(p), want, 'on your own, the page loaded again mid-load');
  C.ok(p.errors.length === 0, 'solo: page errors: ' + p.errors.slice(0, 3).join(' | '));
  await p.context().close();
}
async function room(C, b, host) {
  // (the dev test room, as lib/memsweep.mjs testRoom opens it, on a plain phone page: no memory meters)
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await counted(p); await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
  await p.goto(`http://game.local/index.html?devmp=3&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
  await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 3 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 150000, polling: 500 });
  await pickGame(p, 'pub', 'roam'); await tapIn(p, 360000); await sleep(1500);
  await roomGame(p, 'everyone');
  const want = { place: 'pub', mode: 'everyone', dev: false };
  expect(C, await now(p), want, 'a room, EVERYONE after free roam');
  await outAndBack(C, p, 'a room');
  await reloaded(p, false);
  await tapIn(p, 360000).catch(() => {}); await sleep(2000);
  expect(C, await now(p), want, 'a room, the page loaded again mid-game');
  C.ok(await p.evaluate(() => !!(window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on')).catch(() => false), 'a room, loaded again: not back in the room');
  // mid-load: back to the lobby, the next game, loaded again while it loads
  await p.evaluate(() => window.__gameExit('lobby')); await p.waitForFunction(() => !!document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 60000, polling: 300 }).catch(async (e) => { console.log('  STUCK', JSON.stringify(await p.evaluate(() => ({ scr: [...document.querySelectorAll('#start .screen.on')].map(x => x.dataset.s), step: window.__crashStep, exit: window.__lastExit, on: window.__gameOn, RS: !!window.RS, net: window.ronnieMP && ronnieMP.net && [ronnieMP.net.status, ronnieMP.net.host, ronnieMP.net.players.size], loads: sessionStorage.getItem('rs_t_loads'), ls: !!document.querySelector('#loadscreen.on'), startgone: document.getElementById('start').className, need: window.__needReload, ended: window.__gameEnded, inroom: sessionStorage.getItem('rs_inroom') })).catch(x => String(x)))); throw e; }); await sleep(1500);
  await pickGame(p, 'pub', 'everyone'); await sleep(1500);
  await reloaded(p, false);
  await tapIn(p, 360000).catch(() => {}); await sleep(2000);
  expect(C, await now(p), want, 'a room, the page loaded again mid-load');
  C.ok(p.errors.length === 0, 'room: page errors: ' + p.errors.slice(0, 3).join(' | '));
  await p.context().close();
}

export default async function () {
  const C = checker('comeback'), b = await launch(); let host = null;
  try {
    if (PARTS.includes('dev')) await dev(C, b);
    if (PARTS.includes('solo')) await solo(C, b);
    if (PARTS.includes('room')) { host = await startRoomHost(); await room(C, b, host); }
  } finally { await b.close(); if (host) host.close(); }
  return C.fails;
}
