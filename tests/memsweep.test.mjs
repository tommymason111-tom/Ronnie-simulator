// THE CRASH-AND-MEMORY SWEEP (the owner 2026-12-05: "do tests for everything"; an iPhone's tab was killed for memory
// loading solo with the whole squad, 2.31.212). Every game is loaded on a phone made to look like an iPhone (Safari's
// name, 390 x 844 at 3x) with everything it holds counted (lib/memmeter.js, lib/glmem.js, lib/memsweep.mjs): the JS heap,
// the page's own objects, typed arrays, graphics memory, 2D canvases, decoded pictures and sound, while it loads and
// plays, then again once the garbage is collected. Fails on any page error or crash report, or anything over the iPhone
// budget (lib/memsweep.mjs says where each number comes from). MEM= picks the parts (each well under 25 minutes):
//   solo1     the pub and the bedroom x every solo game, each a fresh load straight in (?go), then a burst of play
//   solo2     the same for Lidl, Lewis's, La Grande Portion and the developer's test grid (solo = both, ~25 minutes)
//   squad     every place's whole-squad game the way a player gets there: the title screen (every squad model
//             downloads there), SOLO, the place, the game, LET'S EAT
//   room1     every pub game in a 12-player room (developer mode's test room: you host, 11 fake players): the first
//             through the lobby, the rest one after another through the READY card, as a host changes game
//   room2     the same for Lidl and Lewis's (room = both; La Grande Portion and the bedroom are solo only)
//   long      leaks: one page through 16 games in a row (three rounds of the pub's games), settled memory must come
//             back to where it was a round before; then 10 places one after another in the same tab through MAIN MENU
//             and the menus (the tab's private memory mustn't grow)
//   longroom  leaks in a 12-player room: 8 games in a row through the READY card
//   quick     (the default, no MEM): the pub whole squad and Lewis's S&D solo, the pub in a 12-player room (free roam,
//             Prop Hunt), 5 games in a row
// PLACES=pub,shop and MODES=everyone,snd narrow any part; PLAY_S= seconds of play per game (default 12, simulated).
// The numbers go to tests/results/memsweep-<part>.json; the worst per place is printed at the end.
import fs from 'fs';
import { launch, phonePage, meter, startGame, sleep, parts, MB, MiB, problems, mark, overBudget, BUDGET, soloMenus, testRoom, roomGame } from './lib/memsweep.mjs';
import { checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { pickGame, tapIn } from './lib/room.mjs';

const PARTS = (process.env.MEM || 'quick').split(',');
const PL = process.env.PLACES ? process.env.PLACES.split(',') : null, MO = process.env.MODES ? process.env.MODES.split(',') : null;
const PLAY_S = +(process.env.PLAY_S || 12);
const want = (place, mode) => (!PL || PL.includes(place)) && (!MO || MO.includes(mode));
// every solo game each place has (main.js PLACE_GAMES less the room-only ones), and the developer's test grid
const SOLO = { pub: ['everyone', 'nights', 'runpub1', 'runpub', 'runpub3', 'boss', 'snd', 'gungame', 'bulkoff', 'bulkoff2', 'roam', 'roam0'], bedroom: ['everyone', 'bulkoff', 'bulkoff2', 'roam', 'roam0'], shop: ['sweep', 'snd', 'gungame', 'roam', 'roam0'], garden: ['bbq', 'boss', 'snd', 'gungame', 'roam', 'roam0'], restaurant: ['date', 'roam', 'roam0'], grid: ['roam'] };
// the whole squad in each place (the game with everyone in it)
const SQUAD = { pub: 'everyone', shop: 'roam', garden: 'roam', restaurant: 'date' };      // (through the menus: the bedroom's off the picker since 2.31.186, so it's only in the solo parts, by ?go link)
// every game a room can play in each place (menu.js gameChoices with a room on)
const ROOM = { pub: ['roam', 'everyone', 'runpub1', 'runpub', 'runpub3', 'imposter', 'imposter2', 'boss', 'prophunt', 'snd', 'gungame', 'bulkoff', 'bulkoffr', 'roam0'], shop: ['sweep', 'prophunt', 'snd', 'gungame', 'roam', 'roam0'], garden: ['bbq', 'boss', 'prophunt', 'snd', 'gungame', 'roam', 'roam0'] };      // (rooms can't pick the bedroom (off the picker) or La Grande Portion (solo only, menu.js SOLO_ONLY))
const QUICK = { solo: [['pub', 'everyone'], ['garden', 'snd']], room: { pub: ['roam', 'prophunt'] }, rounds: ['everyone', 'snd', 'everyone', 'snd', 'everyone'] };
const R1 = ['everyone', 'snd', 'runpub', 'boss', 'bulkoff'], ROUNDS = [...R1, ...R1, ...R1, 'everyone'];
const TOUR = ['pub/everyone', 'shop/sweep', 'garden/bbq', 'restaurant/date', 'shop/snd', 'pub/snd', 'shop/roam', 'garden/snd', 'restaurant/roam', 'pub/everyone'];
// leak limits: what one full round of games may leave behind, once the garbage is collected
const LEAK = { heap: 30e6, gpu: 24e6, canvas: 12e6, nodes: 400, listeners: 150, tab: 150e6 };

const rows = [];
const line = (r) => `  memsweep ${r.part} ${r.place}/${r.mode}: ${r.peak ? 'peak ' + parts(r.peak) : ''}${r.cvMax ? ` · canvas max ${r.cvMax}MB` : ''}${r.play ? ` · playing ${MB(r.play.est)}MB` : ''}${r.settled ? ` · settled ${MB(r.settled.est)}MB` : ''}${r.churn ? ` · churn ${(r.churn / 1e9).toFixed(1)}GB` : ''}${r.tab ? ` · tab private peak ${MiB(r.tab)}MB (all told ${MiB(r.tabAll)}MB)` : ''} · ${r.secs}s`;
const save = () => { try { fs.mkdirSync(ROOT + '/tests/results', { recursive: true }); fs.writeFileSync(ROOT + `/tests/results/memsweep-${PARTS.join('-')}.json`, JSON.stringify(rows, null, 1)); } catch (e) {} };
const record = (r) => { rows.push(r); console.log(line(r)); save(); };      // (kept as it goes: a run that's stopped still leaves its numbers)
// a burst of play: a bite of every kind of food about, the game's own clock run on (attacks, bots, rounds), then a few
// real frames drawn
async function play(p, secs = PLAY_S) {
  await p.evaluate((s) => { const seen = new Set(), it = (RS.items && RS.items.items || []).filter(i => { const d = i.def; if (i.dead || i.heldBy || !d || d.bites < 2 || d.drink || d.prop || d.veg || d.poop || seen.has(i.type)) return false; seen.add(i.type); return true; }).slice(0, 12);
    for (const i of it) RS.bite(i); RS.sim(s, 1 / 30); }, secs).catch((e) => { p.errors.push('play: ' + e.message); });      // (one bite of each kind of food about, then the game's clock run on)
  // (5 NIGHTS: into its intro, where the most is about at once: five rooms, the four and the customers)
  await p.waitForFunction(() => !window.__n5 || __n5.state !== 'wait', null, { timeout: 30000 }).catch(() => {});
  if (await p.evaluate(() => window.__n5?.state === 'warn').catch(() => false)) { await p.evaluate(() => __n5.act('ok')); await p.waitForFunction(() => __n5.rolling, null, { timeout: 30000 }).catch(() => p.errors.push('play: the intro never started')); await p.evaluate(async () => { __n5.film.t = 56; await new Promise(r => setTimeout(r, 300)); await __n5.film.settled(); }); }
  await sleep(2500);
  // (and drawn: what a new game puts on the graphics chip goes there as it's first drawn. A slow machine hadn't drawn one frame of it in 2.5 s, so that game was measured
  // with the last one's still on it, and the next one, drawn, looked like 46-54MB left behind. 2.31.493)
  await p.evaluate(() => new Promise(r => { const f = RS.renderer.info.render, n = f.frame, t = performance.now(), go = () => (f.frame - n >= 12 || performance.now() - t > 30000 ? r() : setTimeout(go, 60)); go(); })).catch(() => {}); await sleep(500);
}
// one window's numbers into a row, its budget checks into C
const ROOM_TOTAL = +(process.env.ROOM_BUDGET_MB || 1250) * 1e6;      // (a 12-player room's own, higher budget: see lib/memsweep.mjs)
function judge(C, r, w, extra = {}) {
  if (/room/.test(r.part)) extra = { total: ROOM_TOTAL, ...extra };
  r.peak = w.peak; r.cvMax = MB(w.max.cv); r.steps = w.steps; r.tab = Math.max(r.tab || 0, w.tab || 0); r.tabAll = Math.max(r.tabAll || 0, w.tabAll || 0);
  for (const f of overBudget(`${r.part} ${r.place}/${r.mode}${extra.what ? ' ' + extra.what : ''}`, w, extra)) C.ok(false, f);
}
// a window of play: its budget checks, and its peak kept in the row
function judgePlay(C, r, w) { r.play = w.peak; r.tab = Math.max(r.tab || 0, w.tab || 0); r.tabAll = Math.max(r.tabAll || 0, w.tabAll || 0); for (const f of overBudget(`${r.part} ${r.place}/${r.mode} playing`, w, /room/.test(r.part) ? { total: ROOM_TOTAL } : {})) C.ok(false, f); }

async function soloCell(C, place, mode) {
  const b = await launch(), t0 = Date.now(), r = { part: 'solo', place, mode };
  try {
    const p = await phonePage(b), m = await meter(b, p); m.watch(); await m.churnStart();
    await startGame(p, { place, mode, dev: place === 'grid' });
    const ch = await m.churnStop(); r.churn = ch.bytes; judge(C, r, (await m.window()), { churn: ch }); await m.mark();
    await play(p); judgePlay(C, r, await m.window());
    await m.stop(); r.settled = await m.settled();
    const bad = problems(p); C.ok(!bad.length, `solo ${place}/${mode}: ${bad.join(' | ')}`);
    C.ok(await p.evaluate(() => RS.director.fullMode).catch(() => null) === mode || place === 'grid', `solo ${place}/${mode}: not in the game asked for`);
  } catch (e) { C.ok(false, `solo ${place}/${mode}: ${String(e.message).slice(0, 300)}`); }
  finally { r.secs = Math.round((Date.now() - t0) / 1000); record(r); await b.close(); }
}
async function squadCell(C, place, mode) {
  const b = await launch(), t0 = Date.now(), r = { part: 'squad', place, mode };
  try {
    const p = await phonePage(b), m = await meter(b, p); m.watch();
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(6000);      // (on the title: the squad's models come down)
    const tw = (await m.window()); r.title = tw.peak; r.tab = tw.tab; r.tabAll = tw.tabAll; for (const f of overBudget(`squad ${place} title screen`, tw)) C.ok(false, f);
    await m.mark(); await m.churnStart();
    await soloMenus(p, place, mode);
    const ch = await m.churnStop(); r.churn = ch.bytes; judge(C, r, (await m.window()), { churn: ch }); await m.mark();
    await play(p); judgePlay(C, r, await m.window());
    await m.stop(); r.settled = await m.settled();
    const [fm, pl] = await p.evaluate(() => [RS.director.fullMode, RS.room.placeId]).catch(() => []);
    C.ok(fm === mode && pl === place, `squad ${place}/${mode}: through the menus it started ${pl}/${fm}`);
    const bad = problems(p); C.ok(!bad.length, `squad ${place}/${mode}: ${bad.join(' | ')}`);
  } catch (e) { C.ok(false, `squad ${place}/${mode}: ${String(e.message).slice(0, 300)}`); }
  finally { r.secs = Math.round((Date.now() - t0) / 1000); record(r); await b.close(); }
}
async function roomPlace(C, host, place, modes) {
  const b = await launch(); let t0 = Date.now();
  try {
    const p = await testRoom(b, host), m = await meter(b, p); m.watch(); await m.mark(); await m.churnStart();
    for (let i = 0; i < modes.length; i++) {
      const mode = modes[i], r = { part: 'room', place, mode }, e0 = mark(p); t0 = Date.now();
      try {
        if (i === 0) { await pickGame(p, place, mode); await tapIn(p); const ch = await m.churnStop(); r.churn = ch.bytes; judge(C, r, (await m.window()), { churn: ch, what: '(through the lobby)' }); }
        else { const ready = await roomGame(p, mode); C.ok(ready, `room ${place}/${mode}: the fake players never all tapped READY`); judge(C, r, (await m.window())); }
        await m.mark(); await play(p); judgePlay(C, r, await m.window());
        r.settled = await m.settled(); r.players = await p.evaluate(() => RS.net.players.size + 1);
        C.ok(r.players === 12, `room ${place}/${mode}: ${r.players} players in the room, not 12`);
        const pl = await p.evaluate(() => RS.room.placeId); C.ok(pl === place, `room ${place}/${mode}: the room's game is at ${pl}`);
        const bad = problems(p, e0); C.ok(!bad.length, `room ${place}/${mode}: ${bad.join(' | ')}`);
      } catch (e) { C.ok(false, `room ${place}/${mode}: ${String(e.message).slice(0, 300)}`); }
      r.secs = Math.round((Date.now() - t0) / 1000); record(r); await m.mark();
      if (C.fails.some(f => f.startsWith(`room ${place}/${mode}: `) && /never|Timeout|closed/.test(f))) break;      // (the room's gone: the rest can't run)
    }
    await m.stop();
  } catch (e) { C.ok(false, `room ${place}: ${String(e.message).slice(0, 300)}`); }
  finally { await b.close(); }
}
// LEAKS: settled memory after each game (garbage collected): one round of games may leave nothing much behind
function leakCheck(C, label, a, z) {
  if (!a || !z) return C.ok(false, `${label}: no measurement`);
  const heap = (s) => s.js + s.emb + s.ab, d = { heap: heap(z) - heap(a), gpu: z.gpu - a.gpu, canvas: z.cv - a.cv, nodes: z.nodes - a.nodes, listeners: z.listeners - a.listeners };
  console.log(`  memsweep ${label}: heap ${MB(heap(a))} -> ${MB(heap(z))}MB, gpu ${MB(a.gpu)} -> ${MB(z.gpu)}MB, canvases ${MB(a.cv)} -> ${MB(z.cv)}MB, nodes ${a.nodes} -> ${z.nodes}, listeners ${a.listeners} -> ${z.listeners}`);
  for (const k of Object.keys(d)) C.ok(d[k] <= LEAK[k], `${label}: ${k} grew by ${k === 'nodes' || k === 'listeners' ? d[k] : MB(d[k]) + 'MB'} in one round of games (limit ${k === 'nodes' || k === 'listeners' ? LEAK[k] : MB(LEAK[k]) + 'MB'}): something left behind each game`);
}
async function rounds(C, seq, place = 'pub') {
  const b = await launch(), t0 = Date.now();
  try {
    const p = await phonePage(b), m = await meter(b, p); await startGame(p, { place, mode: seq[0] }); m.watch();
    const settled = [];
    for (let i = 0; i < seq.length; i++) {
      const mode = seq[i], e0 = mark(p); await m.mark();
      if (i) await p.evaluate((md) => RS.newGame(md), mode);
      await play(p); const w = (await m.window()); const s = await m.settled(); settled.push(s);
      for (const f of overBudget(`long ${place} game ${i + 1} (${mode})`, w)) C.ok(false, f);
      const bad = problems(p, e0); C.ok(!bad.length, `long ${place} game ${i + 1} (${mode}): ${bad.join(' | ')}`);
      console.log(`  memsweep long game ${i + 1} ${mode}: peak ${MB(w.peak && w.peak.est)}MB, settled ${parts(s)}, nodes ${s && s.nodes}`);
    }
    await m.stop();
    // the same game a round apart: the first round's last one against the second round's (all one-off loading done)
    const at = seq.map((x, j) => x === seq[0] ? j : -1).filter(j => j >= 0); if (at.length > 2) leakCheck(C, `long ${place}: ${seq[0]} a round of games apart`, settled[at[at.length - 2]], settled[at[at.length - 1]]);      // (the last round against the one before: the first round fills the caches (each mode's shapes, sounds, food batches), ~+35MB once)
    rows.push({ part: 'long', place, mode: seq.join('>'), settled: settled.map(s => s && MB(s.est)), secs: Math.round((Date.now() - t0) / 1000) });
  } catch (e) { C.ok(false, `long ${place}: ${String(e.message).slice(0, 300)}`); }
  finally { await b.close(); }
}
// 10 places one after another in one tab, the way a player does it (pause, MAIN MENU, the menus): each load starts
// from a fresh page, but the tab (the browser's process) mustn't keep growing
async function tour(C, list) {
  const b = await launch(), t0 = Date.now(), seen = {};
  try {
    const p = await phonePage(b), m = await meter(b, p);
    await p.goto('http://game.local/index.html', { timeout: 180000, waitUntil: 'domcontentloaded' });
    for (let i = 0; i < list.length; i++) {
      const [place, mode] = list[i].split('/'), e0 = mark(p);
      try {
        await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(1500);
        m.watch(); await m.mark(); await soloMenus(p, place, mode); await play(p, 6); const w = (await m.window()); await m.stop();
        const s = await m.settled(), pl = await p.evaluate(() => RS.room.placeId).catch(() => null);
        C.ok(pl === place, `tour ${i + 1} ${place}/${mode}: the menus started ${pl}`);
        for (const f of overBudget(`tour ${i + 1} ${place}/${mode}`, w)) C.ok(false, f);
        const bad = problems(p, e0); C.ok(!bad.length, `tour ${i + 1} ${place}/${mode}: ${bad.join(' | ')}`);
        console.log(`  memsweep tour ${i + 1} ${place}/${mode}: peak ${MB(w.peak && w.peak.est)}MB, settled ${MB(s && s.est)}MB, tab private ${MB(s && s.anon)}MB (all told ${MB(s && s.rss)}MB)`);
        if (seen[list[i]] && s) C.ok(s.anon - seen[list[i]].anon <= LEAK.tab, `tour: ${place}/${mode} the second time holds ${MB(s.anon - seen[list[i]].anon)}MB more of the tab's private memory than the first (limit ${MB(LEAK.tab)}MB)`);
        if (s && !seen[list[i]]) seen[list[i]] = s;
        // MAIN MENU from the pause menu (the title, on the same page since 2.31.261: tests/noreload.test.mjs)
        await p.evaluate(() => document.getElementById('menu-btn').click()); await sleep(500);
        await p.evaluate(() => document.getElementById('pause-quit').click());
        await p.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && ['title', 'players'].includes(s.dataset.s) && !window.RS; }, null, { timeout: 60000 }).catch(() => {});
      } catch (e) { C.ok(false, `tour ${i + 1} ${place}/${mode}: ${String(e.message).slice(0, 300)}`); break; }
    }
  } catch (e) { C.ok(false, `tour: ${String(e.message).slice(0, 300)}`); }
  finally { rows.push({ part: 'tour', place: 'all', mode: list.join('>'), secs: Math.round((Date.now() - t0) / 1000) }); await b.close(); }
}
async function roomRounds(C, host, seq, place = 'pub') {
  const b = await launch();
  try {
    const p = await testRoom(b, host), m = await meter(b, p); await pickGame(p, place, seq[0]); await tapIn(p); m.watch();
    const settled = [];
    for (let i = 0; i < seq.length; i++) { const mode = seq[i], e0 = mark(p); await m.mark();
      if (i) await roomGame(p, mode);
      await play(p); const w = (await m.window()), s = await m.settled(); settled.push(s);
      for (const f of overBudget(`longroom game ${i + 1} (${mode})`, w, { total: ROOM_TOTAL })) C.ok(false, f);
      const bad = problems(p, e0); C.ok(!bad.length, `longroom game ${i + 1} (${mode}): ${bad.join(' | ')}`);
      console.log(`  memsweep longroom game ${i + 1} ${mode}: peak ${MB(w.peak && w.peak.est)}MB, settled ${parts(s)}, nodes ${s && s.nodes}`); }
    await m.stop();
    const k = seq.indexOf(seq[0], 1), k2 = seq.indexOf(seq[0], k + 1);
    if (k > 0) leakCheck(C, `longroom ${place}: ${seq[0]} a round of games apart`, settled[k], settled[k2 > 0 ? k2 : seq.length - 1]);
  } catch (e) { C.ok(false, `longroom: ${String(e.message).slice(0, 300)}`); }
  finally { await b.close(); }
}

export default async function () {
  const C = checker('memsweep'); let host = null;
  const needHost = PARTS.some(x => /^room|^longroom$|^quick$/.test(x));
  try {
    if (needHost) host = await startRoomHost();
    for (const part of PARTS) {
      if (/^solo[12]?$/.test(part)) { for (const [place, modes] of Object.entries(SOLO)) for (const mode of modes) if (want(place, mode) && (part === 'solo' || (part === 'solo1') === ['pub', 'bedroom'].includes(place))) await soloCell(C, place, mode); }
      else if (part === 'squad') { for (const [place, mode] of Object.entries(SQUAD)) if (want(place, mode)) await squadCell(C, place, mode); }
      else if (/^room[12]?$/.test(part)) { for (const [place, modes] of Object.entries(ROOM)) { if (part !== 'room' && (part === 'room1') !== (place === 'pub')) continue; const ms = modes.filter(m => want(place, m)); if (ms.length) await roomPlace(C, host, place, ms); } }
      else if (part === 'long') { await rounds(C, ROUNDS); await tour(C, TOUR); }
      else if (part === 'longroom') await roomRounds(C, host, ['roam', 'prophunt', 'snd', 'everyone', 'roam', 'prophunt', 'snd', 'everyone', 'roam']);
      else if (part === 'quick') {
        for (const [pl, md] of QUICK.solo) if (want(pl, md)) await soloCell(C, pl, md);
        for (const [pl, ms] of Object.entries(QUICK.room)) if (!PL || PL.includes(pl)) await roomPlace(C, host, pl, ms);
        await rounds(C, QUICK.rounds);
      } else C.ok(false, `MEM=${part}: no such part (solo1, solo2, solo, squad, room1, room2, room, long, longroom, quick)`);
    }
  } finally { if (host) await host.close(); }
  // the worst per place, against the budget
  const worst = {}; for (const r of rows) if (r.peak) { const w = worst[r.place]; if (!w || r.peak.est > w.peak.est) worst[r.place] = r; }
  for (const [pl, r] of Object.entries(worst)) console.log(`  memsweep worst at ${pl}: ${MB(r.peak.est)}MB of ${MB(/room/.test(r.part) ? ROOM_TOTAL : BUDGET.total)}MB (${r.part} ${r.mode}, ${parts(r.peak)})`);
  save();
  return C.fails;
}
