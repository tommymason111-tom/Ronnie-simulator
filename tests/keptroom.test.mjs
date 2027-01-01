// A ROOM'S NEXT GAME IN THE SAME PLACE, WHICH EVERYBODY'S PHONE HAS KEPT (js/main.js keepPlace: PLAY in the same place walks straight back in). Real games through the local room server.
//   1  the host and a guest play, and the room goes back to the lobby
//   2  in the lobby the guest changes who they are, and a third player joins: the next game's in the same place. The two who were there walk back into theirs, the third's is made; everybody
//      sees the right people, once each, moving, and the same food
//   3  back in the lobby the host leaves the room: the guest hosts now, and starts it again: two of them, and nobody left over from before
// PLACE=pub|shop|... MODE=roam SAY=1 KEEP=0 (made again each time)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { problems } from './lib/memsweep.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const PLACE = process.env.PLACE || 'pub', MODE = process.env.MODE || 'roam', KEEP = process.env.KEEP !== '0';
const lobby = async (P) => { for (const p of P) await p.evaluate(() => { clearInterval(window.__freeRun); window.__freeRun = 0; window.__gameExit('lobby'); }); for (const p of P) await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS; }, null, { timeout: 60000 }); await sleep(1200); };
// what one page sees: the others (who they are, whose body they've got), itself, the food
const sees = (p) => p.evaluate(() => { const D = RS.director, net = ronnieMP.net, at = (a) => a && a.rag && a.rag.mesh && a.rag.mesh.parent ? 1 : a && a.rig ? 1 : 0; let held = 0; const me = RS.made.scene; const inIt = (o) => { let x = o; while (x.parent) x = x.parent; return x === me; };
  return { place: RS.room.placeId, kept: window.__placeKept || 0, me: ronnieMP.char().id, host: !!net.host, them: [...net.players.values()].map(q => q.char + (q.avatar ? '' : ' (nobody there)')).sort(), avatars: [...net.players.values()].filter(q => q.avatar).length, food: RS.items.items.filter(i => !i.dead).length, npcs: D.g.cast.length, run: D.running, mode: D.fullMode }; });
const spots = (p) => p.evaluate(() => Object.fromEntries([...ronnieMP.net.players.values()].filter(q => q.avatar).map(q => { const a = q.avatar, h = a.head || a.pos || (a.rag && a.rag.head) || (q.pose && q.pose.h) || {}; return [q.char, [h.x, h.y, h.z].map(v => +(+v).toFixed(2))]; })));
export default async function () {
  const C = checker('keptroom'), host = await startRoomHost(), b = await launch();
  try {
    const mk = async () => { const p = await newPage(b, { width: 390, height: 844, mobile: true, late: true }); await p.addInitScript((k) => { window.__keepPlace = k; sessionStorage.setItem('rs_memcap', '99'); sessionStorage.setItem('rs_noup', '1');      /* (a place put up ahead in the lobby counts as kept: tests/upahead's job) */ }, KEEP); p.on('console', m => { if (/the place kept from the last game/.test(m.text())) (p.let = p.let || []).push(m.text().slice(-60)); }); return p; };
    const H = await mk(), G = await mk(); await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'Hosty', 'tommy'); await joinRoom(G, code, 'Guesty', 'ronnie'); await sleep(1000); await readyUp(G); await sleep(300);
    const start = async (W, P) => { await pickGame(W, PLACE, MODE); for (const p of P) { await tapIn(p, 100000).catch(async () => { for (const [i, q] of P.entries()) console.log('  stuck, page ' + i, JSON.stringify(await q.evaluate(() => ({ screen: (document.querySelector('#start .screen.on') || { dataset: {} }).dataset.s, ls: !!document.querySelector('#loadscreen.on'), step: window.__crashStep, RS: !!window.RS, ready: document.body.classList.contains('ready'), gone: document.getElementById('start').classList.contains('gone'), rdy: ronnieMP.ready, status: ronnieMP.net && ronnieMP.net.status, host: ronnieMP.net && ronnieMP.net.host, them: ronnieMP.net && [...ronnieMP.net.players.values()].map(x => x.char + ' ' + x.ready), pick: window.MenuCore.pick(), kept: window.__placeKept })).catch(e => String(e))), problems(q)); throw new Error('a page never got into the game'); }); await freeRun(p); }      /* (not drawing once it's in: the pages share one graphics chip here, and the ones that are playing starved the one still loading) */ await sleep(5000); };
    const say = (n, L) => { if (process.env.SAY) for (const [k, s] of Object.entries(L)) console.log('  ' + n + ' ' + k, JSON.stringify(s)); };
    await start(H, [H, G]); say('1', { H: await sees(H), G: await sees(G) }); await lobby([H, G]);
    // 2
    await G.evaluate(() => window.MenuCore.setChar('joe')); const J = await mk(); await openMenu(J, host.url); await joinRoom(J, code, 'Thirdy', 'chloe'); await sleep(1000); await readyUp(G); await readyUp(J); await sleep(400);
    await start(H, [H, G, J]); { const h = await sees(H), g = await sees(G), j = await sees(J); say('2', { H: h, G: g, J: j });
      C.ok(!KEEP || h.kept === 1 && g.kept === 1 && j.kept === 0, `the second game: kept places taken ${h.kept} ${g.kept} ${j.kept}, not 1 1 0`);
      for (const [k, s, want] of [['the host', h, 'chloe,joe'], ['the guest', g, 'chloe,tommy'], ['the third', j, 'joe,tommy']]) C.ok(s.them.join() === want && s.run && s.place === PLACE, `the second game: ${k} sees ${s.them.join()} (not ${want}), ${s.place}`);
      C.ok(Math.abs(h.food - g.food) <= 2 && Math.abs(h.food - j.food) <= 2, `the second game: food ${h.food} ${g.food} ${j.food}`);
      const was = await spots(G); await H.evaluate(() => { RS.player.rig.position.x += 0.6; }); await sleep(2500); const now = await spots(G); if (process.env.SAY) console.log('  the host moved:', JSON.stringify(was), JSON.stringify(now)); C.ok(was.tommy && now.tommy && Math.hypot(was.tommy[0] - now.tommy[0], was.tommy[2] - now.tommy[2]) > 0.3, 'the second game: the host moved, and the guest never saw it'); }
    await lobby([H, G, J]);
    // 3
    await H.evaluate(() => ronnieMP.net.leave ? ronnieMP.net.leave() : ronnieMP.net.close()); await H.close(); await G.waitForFunction(() => ronnieMP.net.host || ronnieMP.net.players.size === 1, null, { timeout: 90000 }); await sleep(1500);
    const [N, O, n, o] = (await G.evaluate(() => !!ronnieMP.net.host)) ? [G, J, 2, 1] : [J, G, 1, 2]; await readyUp(O); await sleep(400);
    await start(N, [N, O]); { const x = await sees(N), y = await sees(O); say('3', { 'the new host': x, 'the other': y }); C.ok(!KEEP || x.kept === n && y.kept === o, `the third game: kept places taken ${x.kept} ${y.kept}, not ${n} ${o} (let go of: ${JSON.stringify([N.let, O.let])}, away: ${JSON.stringify(await Promise.all([N, O].map(q => q.evaluate(() => document.hidden))))})`);
      C.ok(x.host && !y.host && x.them.length === 1 && y.them.length === 1 && x.avatars === 1 && y.avatars === 1 && x.them[0] === y.me && y.them[0] === x.me, `the third game: the new host sees ${x.them.join()}, the other ${y.them.join()}`); C.ok(Math.abs(x.food - y.food) <= 2, `the third game: food ${x.food} ${y.food}`); }
    for (const [k, p] of [['the guest', G], ['the third', J]]) { const bad = problems(p); C.ok(!bad.length, k + ': ' + bad.join(' | ')); }
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 500)); } finally { await b.close(); if (host.close) await host.close(); }
  return C.fails;
}
