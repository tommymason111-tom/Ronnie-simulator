// BACK INTO THE GAME, HOWEVER SLOW THE PHONES ARE (the owner's iPhone with 12 in the room on 4G, 2026-12-30: "it also is stuck on loading after the crash"). A phone that closed the page in a room's
// game and loaded it again goes back into that game: never sat in the lobby, or on the title, while the game's on. One real page, an upright phone; the other player's only a line to the room. GB= picks:
//   host    the host's still making the place when a mate's page has been loaded again and asks what's on: told there and then (it was told when the host's own load was over, minutes later on a slow phone, and only
//           then began its own: the lobby, or the loading screen, all that time). The room's own order too: made the host while it loads, it answers as the host. Somebody who was never in this room isn't let in that way
//   wait    a guest's page closed as its game loaded, the host busy for longer than the old quarter of a minute: the loading screen, all the way into the game. The lobby never shows
//   slow    a guest's page closed in the game, and held up for 12 s as it opens again with the host's word there to be heard: into the game. Not the title, saying it ended, because twelve seconds went by
//   over    a guest's page loaded again with the host back in the lobby: the lobby at once, saying the game ended
//   gone    the host never heard again: the loading screen's not for ever. The title, saying so
import { WebSocket } from 'ws';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom } from './lib/room.mjs';
const PARTS = (process.env.GB || 'host,wait,slow,over,gone').split(',');
// (a player that's only a line: it beats every 2.4 s as the game does, `h` while it says it's loading)
const line = (host, code, name) => new Promise((ok, no) => { const ws = new WebSocket(`${host.url}/room/${code}?name=${name}&pid=${name.toLowerCase()}12345`), say = ws.say = (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }; ws.got = []; ws.h = 0; ws.quiet = false; ws.on('error', no);
  const beat = setInterval(() => { if (!ws.quiet) say({ t: 'sg', ...(ws.h ? { h: 1 } : {}) }); }, 2400); ws.on('close', () => clearInterval(beat));
  ws.on('message', (d) => { const m = JSON.parse(d); ws.got.push({ ...m, at: Date.now() }); if ((m.t === 'welcome' || m.t === 'join') && !ws.quiet) say({ t: 'hi', name, char: 'tommy' }); if (m.t === 'welcome') { ws.id = m.id; ok(ws); } if (ws.heard) ws.heard(m); }); });
const up = (p, f, a, ms = 45000) => p.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
const page = async (b) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { sessionStorage.setItem('rs_memcap', '99'); }); return p; };
const S = (p) => p.evaluate(() => { const on = document.querySelector('#start .screen.on'), n = window.ronnieMP && ronnieMP.net; return { t: Math.round(performance.now()), ls: !!document.querySelector('#loadscreen.on'), going: !!(window.MenuCore && MenuCore.going()), s: on && on.dataset.s, net: n ? n.status : 'none', said: ((document.getElementById('game-ended') || {}).textContent || '') + ((document.querySelector('.toast') || {}).textContent || ''), step: window.__crashStep }; }).catch((e) => ({ err: String(e.message).slice(0, 60) }));
// what's on the screen from here till `end`: whatever isn't the loading screen (or the page only just opening) is noted
async function watch(p, end, ms) { const seen = []; let s = {}; for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(100)) { s = await S(p); if (s.err) continue; const k = s.ls || !s.s ? '' : `${s.s} at ${(s.t / 1000).toFixed(1)}s`; if (k && !seen.length) seen.push(k); if (end(s)) break; } return { ...s, seen }; }

async function hosting(b, C) {
  const host = await startRoomHost(), L = []; try { const p = await page(b); await openMenu(p, host.url); const code = await hostRoom(p, 'Hosty', 'ronnie'); let ws = await line(host, code, 'Guesty'); L.push(ws); C.ok(await up(p, () => ronnieMP.net.players.size === 1), 'the mate never got in'); ws.say({ t: 'ready', r: 1 }); await up(p, () => !MenuCore.waiting().length);
    await p.evaluate(() => { MenuCore.setPick('pub', 'everyone'); LobbyUI.act.start(); }); C.ok(await up(p, () => !!ronnieMP.net.held, null, 60000), 'the host never began to make the place'); const id = ws.id; ws.terminate(); await sleep(300);
    // (their page again: the same phone, so the same player. And somebody nobody's seen before, into a room with its door locked)
    ws = await line(host, code, 'Guesty'); L.push(ws); C.ok(ws.id === id, 'the mate came back as somebody else'); await p.evaluate(() => { ronnieMP.locked = true; }); const x = await line(host, code, 'Stranger'); L.push(x); const t0 = Date.now(); ws.say({ t: 'whatgame', b: 1 }); x.say({ t: 'whatgame', b: 1 });
    let st = null, told = null; while (Date.now() - t0 < 6000) { await sleep(100); told = ws.got.find(m => m.t === 'setup'); st = await S(p); if (told || !st.ls) break; }
    C.ok(told && told.place === 'pub' && told.mode === 'everyone' && st.ls, `the host still making the place, asked what's on: ${told ? `told ${told.place}/${told.mode} after ${((told.at - t0) / 1000).toFixed(1)}s` : `no answer in ${((Date.now() - t0) / 1000).toFixed(1)}s`} (${JSON.stringify(st)})`); await sleep(400); C.ok(!(await S(p)).ls || !x.got.some(m => m.t === 'setup'), 'a stranger, the room locked, was sent into the game'); if (told) console.log(`  getbackin host: told what's on ${told.at - t0} ms after asking, at ${st.step}`);
    // (made a guest and then the host again by the room while it loads, as when lines drop: it answers as whoever the room last said it is)
    const o = await p.evaluate((id) => { const n = ronnieMP.net, out = []; if (!n.held) return null; const s0 = n.send; n.send = (m) => { if (m.t === 'setup') out.push(m.to); }; const ask = () => { out.length = 0; n.recv(`{"f":"${id}","t":"whatgame","b":1}`); return out.length; }, q = n.held.length, r = []; n.recv(`{"t":"host","id":"${id}","name":"G"}`); r.push(ask()); n.recv(`{"t":"host","id":"${n.id}","name":"H"}`); r.push(ask()); n.held.length = q; n.send = s0; return r; }, id);
    C.ok(!o || o.join() === '0,1', `asked as a guest, then as the host again, while it loads: ${o}`); C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.context().close(); } finally { L.forEach(w => w.close()); await host.close(); }
}
// a guest's page in a game with a line for its host, closed by its phone: `l` as it was still loading. Then opened again
async function closed(b, C, l, { hold = 0, now = null } = {}) {
  const host = await startRoomHost(), code = 'BACK', ws = await line(host, code, 'Hosty'), p = await page(b); await openMenu(p, host.url); await joinRoom(p, code, 'Guesty', 'tommy'); await sleep(300);
  // (what the tab remembers of its room, as js/menu.js markRoom leaves it, a game on; not a whole game loaded for it each time)
  await p.evaluate(([code, l]) => { clearInterval(ronnieMP.askT); sessionStorage.setItem('rs_inroom', JSON.stringify({ code, host: false, n: 1, l, g: 1, place: 'pub', mode: 'everyone', label: 'THE OYSTERFLEET', hint: '', t: Date.now() })); sessionStorage.removeItem('rs_back'); }, [code, l]);
  if (hold) await p.addInitScript((ms) => { const t = setInterval(() => { const n = window.ronnieMP && ronnieMP.net; if (!n) return; clearInterval(t); const e = performance.now() + ms; while (performance.now() < e); }, 20); }, hold);
  if (now) now(ws); await p.reload({ waitUntil: 'commit' }); return { host, ws, p, close: async () => { C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.context().close(); ws.close(); await host.close(); } };
}
async function wait(b, C) {
  const g = await closed(b, C, 1, { now: (ws) => { ws.h = 1; ws.say({ t: 'sg', h: 1 }); } }); try { setTimeout(() => g.ws.say({ t: 'setup', place: 'pub', mode: 'everyone' }), 26000); const s = await watch(g.p, (s) => s.going, 45000);
    C.ok(s.going && !s.seen.length, `the host busy making the game for 26 s: ${s.going ? 'in' : 'never in'}, and not the loading screen: ${s.seen[0] || 'never'} (${JSON.stringify(s)})`); console.log(`  getbackin wait: on its way in at ${(s.t / 1000).toFixed(1)}s, ${s.seen[0] || 'the loading screen all the way'}`); } finally { await g.close(); }
}
async function slow(b, C) {
  const g = await closed(b, C, 0, { hold: 12000, now: (ws) => { ws.heard = (m) => { if (m.t === 'join') ws.say({ t: 'setup', to: m.id, place: 'pub', mode: 'everyone', warm: 0 }); }; } }); try { const s = await watch(g.p, (s) => s.going || (!s.ls && s.net === 'none' && s.s), 45000);
    C.ok(s.going, `held up for 12 s with the game on: ${JSON.stringify(s)}`); console.log(`  getbackin slow: ${s.going ? 'on its way in' : 'put out'} at ${(s.t / 1000).toFixed(1)}s`); } finally { await g.close(); }
}
async function over(b, C) {
  for (const l of [1, 0]) { const g = await closed(b, C, l, { now: (ws) => { ws.heard = (m) => { if (m.t === 'join' || (m.t === 'whatgame' && m.b)) ws.say({ t: 'pick', to: m.f || m.id, place: 'pub', mode: 'everyone' }); }; } }); try { const s = await watch(g.p, (s) => !s.ls && s.net === 'on', 30000); await up(g.p, () => document.querySelector('.toast'), null, 4000); const e = await S(g.p);
    C.ok(e.s === 'room' && e.net === 'on' && !e.ls && s.t < 9000, `the host back in the lobby (closed ${l ? 'as it loaded' : 'in the game'}): ${JSON.stringify(e)}`); C.ok(/game ended/i.test(e.said + s.said), `in the lobby, and not told why: ${JSON.stringify(e)}`); console.log(`  getbackin over (${l ? 'loading' : 'playing'}): in the lobby at ${(s.t / 1000).toFixed(1)}s, "${e.said}"`); } finally { await g.close(); } }
}
async function gone(b, C) {
  const g = await closed(b, C, 0, { now: (ws) => { ws.quiet = true; } }); try { const s = await watch(g.p, (s) => !s.ls && s.net === 'none' && s.s, 30000); await up(g.p, () => document.getElementById('game-ended'), null, 8000); const e = await S(g.p); C.ok(!e.ls && e.net === 'none' && /game ended/i.test(e.said) && s.t < 20000, `nobody there any more: ${JSON.stringify(e)}`); console.log(`  getbackin gone: the title at ${(s.t / 1000).toFixed(1)}s, "${e.said}"`); } finally { await g.close(); }
}
const RUN = { host: hosting, wait, slow, over, gone };
export default async function () { const C = checker('getbackin'), b = await launch(); try { for (const k of PARTS) await RUN[k](b, C).catch(e => C.ok(false, `${k}: ${String(e.stack || e).slice(0, 500)}`)); } finally { await b.close(); } return C.fails; }
