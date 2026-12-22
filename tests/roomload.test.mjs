// A GUEST LOADING INTO A ROOM'S GAME is never put out of the room (the owner, 2026-12-07, an iPhone and an iPad in a room
// of two: "the iPhone got kicked out of the room just as its loading bar reached the end"; rejoining by hand, it joined
// the game fine). Two phones held upright in a real room (the local copy of the room server). RL= picks the parts:
//   broke   the level breaks while the guest's page builds it: the page starts again behind the loading screen, back
//           into the room and its game (it started again on its own, out of the room: main.js runGame's catch)
//   reload  the guest's page loads again in the middle of loading (an iPhone out of memory: Safari loads the page again,
//           at its plain address): back into the room and its game by itself (it was left on the title)
//   block   the guest's page frozen for 20s while it loads (a phone building the level in one go): never dropped, and
//           its pings say it's loading (for a room server that takes out lines silent for long)
//   gl      the guest's graphics lost and back just after its game starts: back into the room and its game
//   update  the host on a newer version: the guest's page updates behind its loading screen, back into the game
//   evict   the guest's page frozen for RL_EVICT_S (70s) while it loads: longer than the room server's silence limit (60s,
//           server/worker.js SILENT_MS), so the room takes it out, and it comes straight back into the game by itself
//   hostfreeze  the HOST's page frozen 90s as the game loads, while the guest's page starts again (back in the lobby): the
//           room takes the host out and gives hosting to the guest in the lobby; back, the host asks for it back, gets it,
//           and the guest comes into the game (it sat in the lobby as the host, and the game had no host)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn } from './lib/room.mjs';
const PARTS = (process.env.RL || 'broke,reload,block,evict,hostfreeze,gl,update').split(',');
const EVICT_S = +(process.env.RL_EVICT_S || 70);

export default async function () {
  const C = checker('roomload'), host = await startRoomHost();
  try { for (const part of PARTS) await one(C, host, part); }
  finally { await host.close(); }
  return C.fails;
}

// (where a page has got to: printed when something's stuck, and every 20s with RL_LOG=1)
const look = (p) => p.evaluate(() => { const n = window.ronnieMP && ronnieMP.net, ls = document.getElementById('loadscreen'), st = document.getElementById('start'), sc = document.querySelector('.screen.on');
  return { url: location.search, step: window.__crashStep, ls: !!(ls && ls.classList.contains('on')), ready: document.body.classList.contains('ready'), title: !!(st && !st.classList.contains('gone')),
    run: !!(window.RS && RS.director && RS.director.running), net: n ? n.status + ' ' + n.code + (n.host ? ' host' : '') + ' ' + n.players.size : null, screen: sc && sc.dataset.s,
    loads: +sessionStorage.getItem('rs_t_loads') || 0, auto: !!window.__autoRejoin, seen: !!window.__setupSeen, mark: (sessionStorage.getItem('rs_inroom') || '').slice(0, 60) }; }).catch(e => ({ err: String(e.message).slice(0, 80) }));
const T0 = Date.now(), say = (s) => { if (process.env.RL_LOG) console.log(`  (${((Date.now() - T0) / 1000).toFixed(0)}s) ${s}`); };

async function one(C, host, part) {
  // (a browser each: two phones, each its own screen; in one browser the page behind barely runs)
  const bh = await launch(), bg = await launch(); let tick = null;
  try {
    const H = await newPage(bh, { width: 390, height: 844, mobile: true }), G = await newPage(bg, { width: 390, height: 844, mobile: true });
    if (process.env.RL_LOG) { let on = false; tick = setInterval(async () => { if (on) return; on = true; try { console.log(`  [${part}] host ${JSON.stringify(await look(H))} guest ${JSON.stringify(await look(G))}`); } finally { on = false; } }, 15000); }
    // (the guest's page loads counted in its tab's own storage, which a reload keeps; and the room's messages it sends)
    await G.addInitScript(() => { if (window.top !== window) return; const k = 'rs_t_loads'; sessionStorage.setItem(k, String(+(sessionStorage.getItem(k) || 0) + 1));
      let last = performance.now(); window.__t_gap = 0; setInterval(() => { const t = performance.now(); window.__t_gap = Math.max(window.__t_gap, t - last); last = t; }, 200);      // (the longest the page stopped for)
      const send0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { if (typeof d === 'string' && d.startsWith('{"t":"ping"') && /"busy":\d/.test(d)) window.__t_busyPings = (window.__t_busyPings || 0) + 1; } catch (e) {} return send0.call(this, d); }; });
    await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'Hosty', 'tommy');
    if (part === 'update') await H.evaluate(() => { window.GAME_BUILD = '9.99.999'; });      // (what the host's hello says it's on)
    await joinRoom(G, code, 'Guesty', 'ronnie'); await sleep(1200); await readyUp(G); await sleep(400);
    const gid = await G.evaluate(() => { window.__t_gap = 0; return ronnieMP.net.id; });
    // (the host counts anyone leaving the room)
    await H.evaluate(() => { const n = ronnieMP.net, em = n.emit.bind(n); window.__t_left = 0; n.emit = (k, ...a) => { if (k === 'leave') window.__t_left++; return em(k, ...a); }; });
    if (part === 'broke') await G.evaluate(() => { const ls0 = window.__ls; window.__ls = (k) => { if (k === 'place') throw new Error('test: the level broke while it was built'); return ls0(k); }; });
    say('START'); await pickGame(H, 'pub', 'roam');
    const frozen = part === 'block' ? 20 : part === 'evict' ? EVICT_S : 0;
    // (the host counts the room taking it out for being silent, and losing hosting)
    await H.evaluate(() => { const n = ronnieMP.net, b0 = n.bye.bind(n); window.__t_silent = 0; window.__t_lostHost = 0;
      n.bye = (m) => { if (m && m.why === 'silent') window.__t_silent++; return b0(m); }; const em2 = n.emit; n.emit = (k, m, ...a) => { if (k === 'host' && m && m.id !== n.id) window.__t_lostHost++; return em2.call(n, k, m, ...a); }; });
    if (part === 'reload' || part === 'hostfreeze' || frozen) await G.waitForFunction(() => document.querySelector('#loadscreen.on') && /^loading: (squad|place)/.test(window.__crashStep || ''), null, { timeout: 120000, polling: 100 });
    if (part === 'hostfreeze') { H.evaluate((ms) => { const t = performance.now(); while (performance.now() - t < ms) { /* frozen */ } }, (EVICT_S + 20) * 1000).catch(() => {}); await sleep(1500); }
    say('the guest is loading'); if (part === 'reload' || part === 'hostfreeze') await G.reload({ waitUntil: 'commit', timeout: 180000 }).catch(() => {});
    let busy = 0; if (frozen) { await sleep(300); busy = await G.evaluate(() => window.__t_busyPings || 0);
      G.evaluate((ms) => { const t = performance.now(); while (performance.now() - t < ms) { /* frozen */ } }, frozen * 1000).catch(() => {}); await sleep(1000); }
    say('the host into its game'); let herr = '';
    const hin = await tapIn(H).then(() => true, (e) => { herr = String(e.message).slice(0, 160); return false; });
    if (!hin) { C.ok(false, `${part}: the host never got into its game (${herr}): ${JSON.stringify(await look(H))} ${H.errors.slice(-3).join(' | ')}; guest ${JSON.stringify(await look(G))}`); return; }
    say('the guest into the game');
    if (part === 'gl') { await tapIn(G); await sleep(1500);
      await G.evaluate(() => { const ext = RS.renderer.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); setTimeout(() => ext.restoreContext(), 1200); });
      // (its page held up drawing the pub (a minute, on GitHub) hasn't heard yet: it's still in the old game, and asking it now found that one)
      await G.waitForFunction(() => +sessionStorage.getItem('rs_t_loads') >= 2, null, { timeout: 180000, polling: 500 }).catch(() => {}); }
    // (into the game; or given up on as soon as it's sat on the title out of any room for 45s: put out of the room)
    let done = false; const out = async () => { let since = 0; while (!done) { await sleep(2000); const s = await look(G);
      if (s.title && !s.ls && !s.net) { since = since || Date.now(); if (Date.now() - since > 45000) return false; } else since = 0; } return false; };
    const ok = await Promise.race([tapIn(G, 300000).then(() => true, () => false), out()]); done = true;
    if (!ok) console.log(`  ${part}: the guest's page: ${JSON.stringify(await look(G))} ${G.errors.slice(-3).join(' | ')}`);
    // (and its line to the room up: a page still building the level can take a while to hear the room's welcome back)
    // (counted in the page's own time, once it's going: held up for longer than the room waits, it's only just been told it was put out)
    if (ok) await Promise.race([sleep(300000), G.evaluate(() => new Promise((r) => { let n = 0; const t = setInterval(() => { if (++n > 60 || (window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && ronnieMP.net.connected && n > 2)) { clearInterval(t); r(); } }, 1000); })).catch(() => {})]);
    if (ok) await H.waitForFunction((g) => ronnieMP.net.players.has(g), gid, { timeout: 60000, polling: 500 }).catch(() => {});
    const guest = () => G.evaluate(() => { const n = window.ronnieMP && ronnieMP.net; return { code: n && n.code, on: n && n.status, place: window.RS && RS.room && RS.room.placeId, drops: (n && n.drops) || 0, loads: +sessionStorage.getItem('rs_t_loads') || 0, gap: Math.round(window.__t_gap || 0), host: !!(n && n.host), run: !!(window.RS && RS.director && RS.director.running), title: !!document.querySelector('#start:not(.gone) .screen.on[data-s="title"]') }; }).catch((e) => ({ err: String(e.message).slice(0, 120) }));
    const theHost = () => H.evaluate((g) => ({ has: ronnieMP.net.players.has(g), n: ronnieMP.net.players.size, left: window.__t_left, host: ronnieMP.net.host, silent: window.__t_silent, lostHost: window.__t_lostHost }), gid).catch((e) => ({ err: String(e.message).slice(0, 120) }));
    // (a page held up for longer than the room waits, while it was the host, still thinks it is as it wakes, till the room's let it back in (hostorders
    // has every order of it, and for how long). And the two pages are asked one after the other, minutes apart if one's held up. So: asked until
    // they've agreed twice running, five minutes at the most, and then it's judged)
    let st = await guest(), hs = await theHost();
    if (ok && part === 'hostfreeze') { const t0 = Date.now(); for (let same = 0; Date.now() - t0 < 300000;) { const good = st.on === 'on' && hs.has && hs.host !== st.host && (hs.host || st.run); if (good && ++same >= 2) break; if (!good) same = 0; await sleep(2000); st = await guest(); hs = await theHost(); }
      console.log(`  hostfreeze: they agreed after ${Math.round((Date.now() - t0) / 1000)}s`); }
    C.ok(ok && st.code === code && st.on === 'on' && st.place === 'pub', `${part}: the guest isn't back in the room's game (room ${code}): ${JSON.stringify(st)}`);
    C.ok(hs.has, `${part}: the host's game hasn't got the guest: ${JSON.stringify(hs)}`);
    // (never dropped for loading slowly: unless the page stopped dead for longer than the room's silence limit (60s; a
    // software-drawn test build under load can), and then it's straight back in, the same page, the same game)
    if (part === 'block') C.ok((!st.drops && !hs.left) || st.gap > 55000, `block: the guest was dropped while its page was frozen ${frozen}s loading: ${JSON.stringify({ ...st, left: hs.left })}`);
    if (frozen) { C.ok(st.loads === 1, `${part}: the guest's page started again after it was frozen ${frozen}s (${st.loads} loads)`); C.ok(busy > 0, `${part}: the guest's pings didn't say it was loading (${busy})`); }
    // (one host, never none and never two, and it's one whose game is running: the host again, or the guest if its game was
    // already going when the room took a slow host out once more. Every order of it, in seconds: hostorders.test.mjs)
    if (part === 'hostfreeze') { C.ok(hs.host !== st.host && (hs.host || st.run), `hostfreeze: there isn't one host with its game running: ${JSON.stringify({ host: hs, guest: st })}`);
      if (!hs.silent) console.log('  hostfreeze: (the room never took the frozen host out: not tested this time)'); }
    if (part === 'reload' || part === 'broke' || part === 'gl' || part === 'update' || part === 'hostfreeze') C.ok(st.loads === 2, `${part}: the guest's page should have loaded twice (${st.loads})`);
    console.log(`  ${part}: guest ${JSON.stringify(st)}, host ${JSON.stringify(hs)}`);
  } finally { clearInterval(tick); await bh.close().catch(() => {}); await bg.close().catch(() => {}); }
}
