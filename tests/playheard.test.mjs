// PLAY TAPPED ON A PAGE THAT'S HELD UP, with the place going up behind the lobby: the loading screen's there within a turn or two, whatever's in the queue. An upright phone, one page at a time, whoever
// else is in the room only a line to it. The page is held up on purpose, and what the room says comes in meanwhile, behind the tap (js/menu.js hearOut).
//   host    a mate's READY that's here but not heard yet when PLAY's tapped: the game starts (it was turned away, "Not ready yet", and nothing ever started: LR=mem stuck for four minutes, 1 run in 3, 2026-12-30).
//           Somebody who really isn't ready still holds it up, their READY a second later doesn't start it by itself, nor does one after another game's been picked
//   guest   the host's START, heard late: the loading screen's up in the turn it's heard in
// PARTS=host,guest
import { WebSocket } from 'ws';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom } from './lib/room.mjs';
const PARTS = (process.env.PARTS || 'host,guest').split(',');
const line = (host, code, name) => new Promise((ok, no) => { const ws = new WebSocket(`${host.url}/room/${code}?name=${name}&pid=${name.toLowerCase()}12345`); ws.on('error', no); const say = ws.say = (m) => ws.send(JSON.stringify(m)); ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'welcome' || m.t === 'join') say({ t: 'hi', name, char: 'tommy' }); if (m.t === 'welcome') ok(ws); }); });
const up = (p, f, a, ms = 45000) => p.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
const page = async (b) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { sessionStorage.setItem('rs_memcap', '99'); }); return p; };
// (the page stopped dead for `ms`, `say` said to it meanwhile, then what's done at the end of it, all in the one turn. And how many turns after that the loading screen was up)
async function held(p, say, then, ms = 1500) {
  const on = p.waitForEvent('console', { predicate: (m) => m.text() === 'held up', timeout: 60000 });
  const r = p.evaluate(([ms, then]) => new Promise((done) => setTimeout(() => { console.log('held up'); const t = performance.now(); while (performance.now() - t < ms);
    const before = MenuCore.waiting().length; if (then) new Function(then)(); const says = (document.querySelector('.toast') || {}).textContent || '', on = () => document.getElementById('loadscreen').classList.contains('on'), from = performance.now(); let n = 0;
    (function look() { if (on() || (n >= 12 && performance.now() - from > 1000)) return done({ before, says, load: on(), turns: n, waiting: MenuCore.waiting().length, ms: Math.round(performance.now() - from) }); n++; setTimeout(look, 0); })(); }, 0)), [ms, then]);
  await on; await sleep(200); say(); return r;
}
const TAP = 'LobbyUI.act.start()', goingUp = (p) => up(p, () => /putting up the pub/.test(window.__crashStep || '') || (window.__upStats || {}).done);
async function hosting(b, C) {
  const host = await startRoomHost(); let ws; try { const p = await page(b); await openMenu(p, host.url); const code = await hostRoom(p, 'Hosty', 'ronnie'); ws = await line(host, code, 'Guesty'); C.ok(await up(p, () => ronnieMP.net.players.size === 1), 'the mate never got in'); await p.evaluate(() => MenuCore.setPick('pub', 'everyone'));
    C.ok(await goingUp(p), 'the pub was never put up behind the lobby'); const ready = (r) => () => ws.say({ t: 'ready', r }), heard = (n) => up(p, (n) => MenuCore.waiting().length === n, n);
    let r = await held(p, () => {}, TAP); C.ok(r.before === 1 && /Not ready yet: Guesty/.test(r.says) && !r.load, 'somebody who isn\'t ready, and PLAY: ' + JSON.stringify(r));
    ready(1)(); C.ok(await heard(0), 'their READY was never heard'); await sleep(600); C.ok(!(await p.evaluate(() => MenuCore.going())), 'their READY, a second after the tap, started the game by itself'); ready(0)(); await heard(1);
    r = await held(p, ready(1), TAP + '; MenuCore.setPick("garden", "roam")'); C.ok(r.before === 1 && !r.load && !(await p.evaluate(() => MenuCore.going())), 'another game picked straight after the tap, and it started: ' + JSON.stringify(r)); ready(0)(); await heard(1); await p.evaluate(() => MenuCore.setPick('pub', 'everyone'));
    r = await held(p, ready(1), TAP); C.ok(r.before === 1, 'their READY was heard before the tap: that\'s not what this is for ' + JSON.stringify(r)); C.ok(r.load && r.turns <= 4, 'PLAY, with their READY here and not heard yet: no loading screen: ' + JSON.stringify(r)); console.log('  playheard host: the loading screen up ' + r.turns + ' turns after the tap (' + r.ms + ' ms)');
    C.ok(await up(p, () => MenuCore.gone() && /^loading/.test(window.__crashStep || '')), 'the loading screen, and no game being made behind it'); C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.context().close(); } finally { if (ws) ws.close(); await host.close(); }
}
async function guest(b, C) {
  const host = await startRoomHost(), code = 'HELD'; let ws; try { ws = await line(host, code, 'Hosty'); const p = await page(b); await openMenu(p, host.url); await joinRoom(p, code, 'Guesty', 'ronnie'); ws.say({ t: 'pick', place: 'pub', mode: 'everyone' }); C.ok(await up(p, () => MenuCore.pick().place === 'pub' && !MenuCore.amHost()), 'the guest never heard the pick');
    C.ok(await goingUp(p), 'the pub was never put up behind the guest\'s lobby'); const r = await held(p, () => ws.say({ t: 'setup', place: 'pub', mode: 'everyone' }), ''); C.ok(r.load && r.turns <= 4, 'the host\'s START, heard late: no loading screen for the guest: ' + JSON.stringify(r)); console.log('  playheard guest: the loading screen up ' + r.turns + ' turns after it could be heard (' + r.ms + ' ms)');
    C.ok(await up(p, () => MenuCore.gone() && /^loading/.test(window.__crashStep || '')), 'the guest\'s loading screen, and no game being made behind it'); C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.context().close(); } finally { if (ws) ws.close(); await host.close(); }
}
export default async function () { const C = checker('playheard'), b = await launch(); try { if (PARTS.includes('host')) await hosting(b, C); if (PARTS.includes('guest')) await guest(b, C); } catch (e) { C.ok(false, String(e.stack || e).slice(0, 600)); } finally { await b.close(); } return C.fails; }
