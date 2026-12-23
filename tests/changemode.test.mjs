// A GAME CHANGED FOR ANOTHER, BY ITS OWN BUTTONS (main.js newGame, readyAhead): the game you're in carries on till everybody the next one needs has
// been made, then it starts with all of them there, nobody made on the spot. (RS.newGame, the tests' own way, starts at once: this is the players'.)
// 390x844 with touch.
//   solo    the pause menu's picker, then the end card's PLAY AGAIN
//   four    a boss fight, Search & Destroy, Date Night, Search & Destroy again: the right boss, the shop back, the benches back, no power-up carried over
//   mp      two real games in a room, both playing the same person, by the READY card
//   twice   the host changes the game again while the guest (a much slower phone) is still waiting for the first one's people: everyone's in the last one
//   away    in that wait the guest's line drops; then they leave; then somebody new joins: nobody's stuck, and all in the host's game
//   crowd   twelve of you, all the same person: everybody's seen, before and after a change of game
// CHANGEMODE=solo,four,... (all of them)
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { soloMenus } from './lib/memsweep.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const ONLY = process.env.CHANGEMODE || 'solo,four,mp,twice,away,crowd', PHONE = { width: 390, height: 844, mobile: true };
// (in the page, from here on: bodies made on the spot, and what each game started with)
const WATCH = async () => { const B = (await import('./js/bodies.js')).bodyStats, D = RS.director, was = D.start.bind(D); window.__starts = [];
  D.start = (id, ...a) => { const m0 = B.missed, r = was(id, ...a); __starts.push({ id, spot: B.missed - m0, cast: D.cast.length, bare: D.cast.filter(c => !(c.rag && c.rag.mesh)).map(c => c.id) }); return r; }; };
const started = (p, mode, ms = 90000) => p.waitForFunction((m) => __starts.some(s => s.id === m), mode, { timeout: ms, polling: 100 }).then(() => ev(p, () => __starts.splice(0)), () => null);
const pick = async (p, mode) => { await ev(p, () => { document.getElementById('menu-btn').click(); }); await sleep(400); await ev(p, () => document.getElementById('pause-mode').click()); if (!(await wait(p, (m) => document.querySelector(`#pause-mode-list .flip[data-id="${m}"]`), mode, 20000))) throw new Error(`${mode} isn't in the pause menu's games: ` + await ev(p, () => JSON.stringify({ place: RS.room.placeId, mode: RS.director.fullMode, body: document.body.className, ids: [...document.querySelectorAll('#pause-mode-list .flip')].map(f => f.dataset.id) }))); await sleep(400);
  await ev(p, (m) => { const f = document.querySelector(`#pause-mode-list .flip[data-id="${m}"]`); if (!f.classList.contains('sel')) f.click(); }, mode); await sleep(400); await ev(p, () => document.querySelector('#pause-mode-list .mp-go').click()); };
async function solo(b, C) {
  const p = await newPage(b, PHONE); await startGame(p, { place: 'pub', mode: 'roam' }); await ev(p, () => { RS.renderer.render = () => {}; }); await ev(p, WATCH);
  for (const mode of ['boss', 'everyone']) { await pick(p, mode); const s = await started(p, mode); C.ok(s, `solo: ${mode} never started`); if (!s) return;
    const g = s[s.length - 1]; C.ok(s.length === 1 && !g.bare.length && g.spot === 0, `solo: ${mode} started with people made on the spot, or without a body, or twice: ${JSON.stringify(s)}`); console.log(`  changemode ${mode}: ${JSON.stringify(g)}`); await sleep(2500);
    C.ok(await ev(p, () => !RS.director.lateHold && !document.body.classList.contains('paused')), `solo: ${mode}: still held, or the pause menu still up`); }
  await ev(p, () => RS.director.end()); await p.waitForFunction(() => RS.G.over, null, { timeout: 30000 }); await sleep(6000); await ev(p, () => { __starts.length = 0; (document.getElementById('over-again').offsetParent ? document.getElementById('over-again') : document.getElementById('end-again')).click(); });
  const s = await started(p, 'everyone'); C.ok(s && !s[0].bare.length && s[0].spot === 0, `solo: PLAY AGAIN: ${JSON.stringify(s)}`); C.ok(await ev(p, () => !RS.G.over && !document.body.classList.contains('gameover')), 'solo: PLAY AGAIN: the end card is still up');
  C.ok(!p.errors.length, 'solo: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close(); }
const wait = (p, f, a, ms = 60000) => p.waitForFunction(f, a, { timeout: ms, polling: 200 }).then(() => true, () => false);
const change = async (p, C, mode, tag) => { await pick(p, mode); const s = await started(p, mode); C.ok(s && s.length === 1 && !s[0].spot && !s[0].bare.length, `${tag}: ${mode}: ${JSON.stringify(s)}`); await sleep(1500); return !!s; };
const shop = async (p, C, tag) => { const up = await wait(p, () => { const s = RS.director.snd, e = document.getElementById('sd-pick'); return s && s.phase === 'buy' && s.pickOpen && e && e.classList.contains('on'); }, null, 40000);
  C.ok(up, `${tag}: the shop never opened: ${JSON.stringify(await ev(p, () => { const s = RS.director.snd; return s && [s.phase, s.pickOpen, s.round]; }))}`); };
async function four(b, C) {
  const p = await newPage(b, PHONE); await startGame(p, { place: 'pub', mode: 'roam' }); await ev(p, WATCH); await ev(p, () => { RS.renderer.render = () => {}; window.__bossPick = 'noah'; window.__bossArena = 'beergarden'; window.__nb = RS.room.blockers.length; });
  await change(p, C, 'boss', 'four'); const f = await ev(p, () => { const B = RS.director.boss; return { id: B && B.id, arena: B && B.arena, cleared: RS.room.patio.cleared }; }); C.ok(f.id === 'noah' && f.arena === 'beergarden' && f.cleared, `four: not Noah in the beer garden: ${JSON.stringify(f)}`);
  // (S&D is only in the menus in a room: started by hand here)
  await ev(p, () => RS.newGame('snd')); C.ok(await started(p, 'snd'), 'four: S&D never started'); await shop(p, C, 'four, after the boss'); const l = await ev(p, () => ({ boss: !!RS.director.boss, hud: / ?on\b/.test((document.querySelector('#boss-hud') || {}).className || ''), cleared: RS.room.patio.cleared, back: RS.room.blockers.length === window.__nb, mesh: RS.scene.getObjectByName('patio furniture').visible }));
  C.ok(!l.boss && !l.hud && !l.cleared && l.back && l.mesh, `four: the boss fight left something behind, or the benches aren't back: ${JSON.stringify(l)}`);
  const to = async (place, mode) => { await ev(p, () => window.__gameExit('title')); C.ok(await wait(p, () => !window.RS && document.querySelector('#start .screen.on')), 'four: never got out of the game'); await sleep(1500); await soloMenus(p, place, mode); C.ok(await wait(p, (pl) => window.RS && document.body.classList.contains('ready') && RS.room.placeId === pl && !document.querySelector('#loadscreen.on'), place, 240000), `four: never got into ${place}/${mode}`);
    await ev(p, () => { RS.renderer.render = () => {}; const g = document.getElementById('play-flat'); if (g && g.offsetParent) g.click(); }); await sleep(1500); };
  await to('restaurant', 'roam'); await ev(p, WATCH); const on = await ev(p, () => { const U = RS.powerups; U.give('speed'); U.place('double', RS.player.head.clone().add({ x: 3, y: 0, z: 0 }), 'x1'); return [Object.keys(U.active).length, U.orbs.length]; });
  await change(p, C, 'date', 'four'); const d = await ev(p, () => ({ mode: RS.director.mode, on: Object.keys(RS.powerups.active).length, orbs: RS.powerups.orbs.length, speed: RS.player.puSpeed })); C.ok(on[0] === 1 && on[1] === 1 && d.mode === 'date' && !d.on && !d.orbs && d.speed === 1, `four: a power-up carried into Date Night: ${JSON.stringify([on, d])}`);
  await to('pub', 'roam'); await ev(p, () => RS.newGame('snd')); await shop(p, C, 'four, S&D again'); C.ok(!p.errors.length, 'four: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); await p.context().close(); }
// (a room of two in Free Roam at the pub, the guest's phone much the slower: it's still making the next game's people well after the host's done)
const pair = async (b, url) => { const H = await newPage(b, PHONE), G = await newPage(b, PHONE); await openMenu(H, url); await openMenu(G, url); const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'GUESTY', 'chloe'); await readyUp(G); await sleep(800); await pickGame(H, 'pub', 'roam0');
  for (const p of [H, G]) await tapIn(p); for (const p of [H, G]) { await ev(p, () => { RS.renderer.render = () => {}; }); await freeRun(p); await ev(p, WATCH); } G.cdp = await G.context().newCDPSession(G); return [H, G, code]; };
const slow = (p, k) => p.cdp.send('Emulation.setCPUThrottlingRate', { rate: k });
// (the host's half: the card up, the others tapping READY if they're there, START)
const change2 = async (H, G, mode, late = false) => { await pick(H, mode); if (G) { await wait(G, () => { const e = document.querySelector('#rc-card .rc-ready'); return e && e.offsetParent && !e.classList.contains('on'); }, null, 40000); await ev(G, () => document.querySelector('#rc-card .rc-ready').click()); } if (!(await wait(H, () => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, 40000))) return; if (late) await ev(G, async () => { (await import('./js/bodies.js')).none(); });      /* (late: what the guest's phone had made ahead is gone, so it's behind when the host starts) */
  await ev(H, () => document.querySelector('#rc-card .rc-go').click()); };
const all = (ps, mode, ms = 120000) => Promise.all(ps.map(p => wait(p, (m) => window.RS && RS.director.fullMode === m && RS.director.running && !RS.director.lateHold, mode, ms)));
const only = (p) => ev(p, () => ({ mode: RS.director.fullMode, boss: !!RS.director.boss, snd: !!RS.director.snd, ph: !!RS.director.prophunt, im: !!RS.director.imposter, sdui: !!document.querySelector('#sd-ui'), over: !!RS.G.over, starts: __starts.map(s => s.id) }));
async function twice(b, C) { const host = await startRoomHost(); try { const [H, G] = await pair(b, host.url); await slow(G, 6);
    await change2(H, G, 'everyone', true); await wait(H, () => RS.director.mode === 'everyone', null, 90000); await change2(H, G, 'snd'); await slow(G, 1); const ok = await all([H, G], 'snd'); await sleep(6000); const h = await only(H), g = await only(G);
    C.ok(ok.every(Boolean) && [h, g].every(x => x.mode === 'snd' && x.snd && !x.boss && !x.over && x.starts[x.starts.length - 1] === 'snd' && x.starts.filter(m => m === 'snd').length === 1), `twice: not everyone's in the last game, once: ${JSON.stringify([h, g])}`); console.log(`  changemode twice: host ${h.starts}, guest ${g.starts}`);
    // (and there and back: the first one picked again while the second's still on its way)
    await slow(G, 6); await change2(H, G, 'everyone', true); await sleep(300); await change2(H, G, 'roam'); await slow(G, 1); const ok2 = await all([H, G], 'roam'); await sleep(5000); const h2 = await only(H), g2 = await only(G);
    C.ok(ok2.every(Boolean) && [h2, g2].every(x => x.mode === 'roam' && !x.snd && !x.boss && !x.sdui), `twice: changed twice again: ${JSON.stringify([h2, g2])}`);
    for (const [n, p] of [['host', H], ['guest', G]]) C.ok(!p.errors.length, `twice: ${n}'s page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await host.close(); } }
async function away(b, C) { const host = await startRoomHost(); try { const [H, G, code] = await pair(b, host.url);
    await slow(G, 6); await change2(H, G, 'everyone', true); await wait(H, () => RS.director.mode === 'everyone', null, 90000); await ev(G, () => RS.net.ws.close()); await slow(G, 1); const ok = await all([H, G], 'everyone'); await sleep(4000); const g = await only(G), h = await only(H);
    C.ok(ok.every(Boolean) && g.mode === 'everyone' && await ev(G, () => RS.net.connected && RS.director.remote), `away: the guest's line dropped in the wait: ${JSON.stringify([h, g])}`);
    // they leave in the wait: the host's game carries on; and somebody new comes in while it's changing again
    await slow(G, 6); await change2(H, G, 'snd', true); await sleep(300); await G.context().close(); C.ok((await all([H], 'snd'))[0], `away: the guest left in the wait and the host never started: ${JSON.stringify(await only(H))}`);
    const N = await newPage(b, PHONE); await openMenu(N, host.url); await wait(H, () => !RS.net.players.size, null, 90000); await change2(H, null, 'roam'); await joinRoom(N, code, 'NEWBY', 'harry').catch(() => {}); await tapIn(N); await ev(N, () => { RS.renderer.render = () => {}; }); await freeRun(N); const ok3 = await all([H, N], 'roam'); await sleep(3000);
    const seen = await wait(H, () => { const q = [...RS.net.players.values()]; return q.length === 1 && q[0].avatar && q[0].avatar.c.rag.mesh; }) && await wait(N, () => { const q = [...RS.net.players.values()]; return q.length === 1 && q[0].avatar && q[0].avatar.c.rag.mesh; });
    C.ok(ok3.every(Boolean) && seen, `away: somebody who joined as the game changed isn't in it, or isn't seen: ${JSON.stringify([ok3, seen])}`); for (const [n, p] of [['host', H], ['newcomer', N]]) C.ok(!p.errors.length, `away: ${n}'s page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await host.close(); } }
async function crowd(b, C) { const host = await startRoomHost(), N = 11; try { const p = await newPage(b, PHONE);
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); sessionStorage.setItem('rs_fakesame', '1'); localStorage.setItem('rs_mp_char', 'aidan'); localStorage.setItem('rs_uname', 'BIG J'); } catch (e) {} }); await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    C.ok(await wait(p, (n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char === 'aidan'); }, N, 120000), 'crowd: the room never filled'); await pickGame(p, 'pub', 'roam'); await tapIn(p); await ev(p, () => { RS.renderer.render = () => {}; });
    const seen = (ms) => wait(p, (n) => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.c.rag && q.avatar.c.rag.mesh).length === n, N, ms); C.ok(await seen(20000), `crowd: twelve Aidans, ${await ev(p, () => [...RS.net.players.values()].filter(q => !q.avatar).length)} never seen`); await ev(p, WATCH);
    await pick(p, 'snd'); await wait(p, () => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }); await ev(p, () => document.querySelector('#rc-card .rc-go').click()); const s = await started(p, 'snd'); C.ok(s && s.length === 1 && !s[0].spot, `crowd: ${JSON.stringify(s)}`); await shop(p, C, 'crowd'); C.ok(await seen(20000), 'crowd: somebody not seen after the change');
    C.ok(!p.errors.length, 'crowd: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await host.close(); } }
async function mp(b, C) {
  const host = await startRoomHost(); try { const H = await newPage(b, PHONE), G = await newPage(b, PHONE); await openMenu(H, host.url); await openMenu(G, host.url);
    const code = await hostRoom(H, 'HOSTY', 'aidan'); await joinRoom(G, code, 'GUESTY', 'aidan'); await readyUp(G); await sleep(800); await pickGame(H, 'pub', 'roam'); for (const p of [H, G]) await tapIn(p); for (const p of [H, G]) { await ev(p, () => { RS.renderer.render = () => {}; }); await freeRun(p); }
    const seen = (p) => p.waitForFunction(() => { const q = [...RS.net.players.values()]; return q.length === 1 && q[0].avatar && q[0].avatar.c.rag.mesh; }, null, { timeout: 60000, polling: 300 }).then(() => true, () => false);
    C.ok(await seen(H) && await seen(G), 'mp: two of you playing Aidan: one of you is never seen'); for (const p of [H, G]) await ev(p, WATCH);
    for (const mode of ['boss', 'roam']) { await pick(H, mode); await G.waitForSelector('#rc-card .rc-ready', { timeout: 20000 }); await sleep(1000); await ev(G, () => document.querySelector('#rc-card .rc-ready').click());
      await H.waitForFunction(() => { const g = document.querySelector('#rc-card .rc-go'); return g && !g.disabled; }, null, { timeout: 20000 }); await ev(H, () => document.querySelector('#rc-card .rc-go').click());
      const h = await started(H, mode), t0 = Date.now(), g = await started(G, mode); C.ok(h && g, `mp: ${mode}: ${h ? '' : 'the host'} ${g ? '' : 'the guest'} never started it`); if (!h || !g) return;
      C.ok(h.length === 1 && g.length === 1 && !h[0].bare.length && !g[0].bare.length, `mp: ${mode}: ${JSON.stringify([h, g])}`); console.log(`  changemode room ${mode}: made on the spot ${h[0].spot}/${g[0].spot} (nobody in a room waits for that: main.js newGame); the guest's ${((Date.now() - t0) / 1000).toFixed(1)}s after the host's`);
      C.ok(await seen(H) && await seen(G), `mp: ${mode}: somebody's not seen`); await sleep(2000); }
    for (const [n, p] of [['host', H], ['guest', G]]) C.ok(!p.errors.length, `mp: ${n}'s page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await host.close(); } }
export default async function () {
  const C = checker('changemode'), b = await launch();
  for (const [k, f] of [['solo', solo], ['four', four], ['mp', mp], ['twice', twice], ['away', away], ['crowd', crowd]]) if (ONLY.split(',').includes(k)) await f(b, C).catch((e) => C.ok(false, `${k}: ` + String(e.stack || e).slice(0, 500)));
  await b.close(); return C.fails;
}
