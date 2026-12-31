// PLAYER STATS (2.31.392, the owner: a leaderboard that tracks stats per username), against the real server code run locally.
//   server: a room takes a game's stats only from its host, only about players in the room now (two people at least), cut
//     to what one game can hold, never passed on to the others; the friends room counts a player only if their own device
//     (their friends heartbeat's pid) was the one in the room and they have a username; a game every 45s and 60 a day each;
//     the boards (top 20, your place, ties share it), anyone's page (by username or id, yours), a rename keeps them;
//     nothing from outside reaches /stats-in; nonsense changes nothing
//   own (Node): KICK ABOUT and ROCKET LEAGUE played on your own count too, from your own record (worker.js OWN): once, whatever's sent again or in whatever order a room and
//     your phone say it; 40 matches a day at most and no faster than they can be played; no more wins or goals than the matches hold; what was on a phone from before comes over once;
//     a room's rows made up, or for ROCKET LEAGUE too big; rude names never get on a board
//   ui (390x844): the leaderboards' PLAYER STATS: a board, the games' chips, tap a name for their page, YOUR STATS, "not
//     switched on yet", all on the screen and nothing over anything; reportGame's rules (developer mode, fake players, a
//     server without stats, a guest); each mode's own end sends what it should (S&D, Imposter, Prop Hunt, the boss fight,
//     a game played)
//   game: two real games in a room play a RANKED EAT-OFF to the end: both usernames get the game, the winner the win
//   rl (390x844): ROCKET LEAGUE on your own, signed in, against the real server code: a match finished is on the server under the username (45 s apart at most), with what was in the
//     device's locker from before, once; the trophy's on the full time page; practice counts for nothing; what a room's host sends
//   end (390x844): a ranked eat-off whose host hears nothing from a phone at the end: it's still in the result, with its last score
// STATS_ONLY=server,own,ui,rl,game,end narrows it; SHOT_DIR keeps the screenshots.
import path from 'path';
import { pathToFileURL } from 'url';
import { launch, newPage, startGame, sleep, sized, checker, ROOT } from './lib/game.mjs';
import { installGlobals, makeEnv } from './lib/durable.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const ONLY = (process.env.STATS_ONLY || 'server,own,ui,rl,game,end').split(','), SHOTS = process.env.SHOT_DIR || '/tmp';

async function serverPart(C) {
  installGlobals();
  const mod = await import(pathToFileURL(path.join(ROOT, 'server/worker.js')).href + '?t=' + Date.now()), worker = mod.default;
  const { env, roomFor } = makeEnv(mod.Room);
  const real = Date.now; let T = Date.UTC(2026, 11, 13, 9, 0, 0); Date.now = () => T;      // (a fixed morning: the day's cap and the gaps, on a clock the test moves)
  try {
    let ipN = 0;
    const fr = async (body) => { const r = await worker.fetch(new Request('https://x/fr', { method: 'POST', body: JSON.stringify(body), headers: { 'cf-connecting-ip': '10.7.0.' + (ipN++ % 250) } }), env, {}); let j = null; try { j = await r.json(); } catch (e) {} return { st: r.status, j }; };
    const K = (n) => ('statkey' + n + 'x'.repeat(30)).slice(0, 24);
    const acct = async (n, u, pid) => { const k = K(n), j = (await fr({ a: 'hb', k, c: 'chloe', pid })).j; if (u) await fr({ a: 'name', k, u }); return { k, id: j && j.id, pid, u }; };
    const A = await acct(1, 'Ally_A', 'pida0001'), B = await acct(2, 'Bob_B', 'pidb0001'), Cc = await acct(3, 'Cat_C', 'pidc0001'), D = await acct(4, '', 'pidd0001'), E = await acct(5, 'Eve_E', 'pide0001'), F = await acct(6, 'Fay_F', 'pidf0001'), G = await acct(7, 'Gus_G', 'pidg0001');
    C.ok([A, B, Cc, D, E, F, G].every(x => /^[A-HJ-NP-Z2-9]{6}$/.test(x.id || '')), 'the accounts weren\'t made');
    const inRoom = async (xs, room) => { for (const x of xs) await fr({ a: 'hb', k: x.k, pid: x.pid, s: 'game', room }); };      // (each one's own game, signed in, saying where it is: every 15s in the game)
    const joinTo = async (code, name, pid) => { const res = await worker.fetch(new Request(`https://x/room/${code}?name=${name}&pid=${pid}`, { headers: { Upgrade: 'websocket' } }), env, {}); return res.webSocket && res.webSocket.peer; };
    const sA = await joinTo('STAT', 'A', A.pid), sB = await joinTo('STAT', 'B', B.pid), sC = await joinTo('STAT', 'C', Cc.pid), sD = await joinTo('STAT', 'D', D.pid), sE = await joinTo('STAT', 'E', 'pidx0009'), sG = await joinTo('STAT', 'G', G.pid);      // (E: not the device E's heartbeat came from; G: G's device id, borrowed, while G's own game is on the menus)
    const R = roomFor('STAT'), FS = roomFor('__friends__').state.storage;
    await inRoom([A, B, Cc, D, E, F], 'STAT'); await inRoom([G], '');      // (F says it's in the room but isn't)
    const tick = async (ms, hb = true) => { T += ms; for (const s of [sA, sB, sC, sD, sE, sG]) await R.room.webSocketMessage(s, '{"t":"ping","c":1}'); if (hb) { await inRoom([A, B, Cc, D, E, F], 'STAT'); await inRoom([G], ''); } };      // (time goes by, and everyone's line stays alive: a minute's silence and the room lets them go)
    C.ok(JSON.parse(sA.got[0]).stats === 1 && JSON.parse(sA.got[0]).host === true, 'the welcome should say the room takes stats (and A hosts)');
    const say = async (s, m) => { await R.room.webSocketMessage(s, typeof m === 'string' ? m : JSON.stringify(m)); await sleep(30); };
    const st = async (a) => ((await FS.get('s:' + a.id)) || { m: {} }).m;
    const before = sB.got.length;
    await say(sA, { t: 'stats', m: 'STAT-1', mode: 'snd', rows: [
      { id: A.pid, fc: A.id, w: 1, k: 9999, hs: 3, pl: 1 }, { id: B.pid, fc: B.id, w: 1, k: 5, d: 2 }, { id: Cc.pid, fc: Cc.id, k: 2, d: -4, hs: 'x' },
      { id: D.pid, fc: D.id, k: 7 }, { id: 'pidx0009', fc: E.id, k: 7 }, { id: F.pid, fc: F.id, k: 7 }, { id: G.pid, fc: G.id, k: 7 }, { id: B.pid, fc: B.id, k: 50 }, { id: 'bot1', fc: 'ZZZZZZ', k: 9 }] });
    let a = await st(A), b = await st(B), c = await st(Cc);
    C.ok(a.snd && a.snd.g === 1 && a.snd.w === 1 && a.snd.k === 80 && a.snd.hs === 3 && a.snd.pl === 1, `the host's own game, cut to a game's most: ${JSON.stringify(a)}`);
    C.ok(b.snd && b.snd.g === 1 && b.snd.w === 1 && b.snd.k === 5 && b.snd.d === 2, `B's game: ${JSON.stringify(b)}`);
    C.ok(c.snd && c.snd.g === 1 && !c.snd.w && c.snd.k === 2 && !c.snd.d && !c.snd.hs, `C's game (nonsense numbers left out): ${JSON.stringify(c)}`);
    C.ok(!(await st(D)).snd && !(await st(E)).snd && !(await st(F)).snd && !(await st(G)).snd, 'no username / not their device / not in the room / a borrowed device id: counted anyway');
    C.ok(!sB.got.slice(before).some(m => m.includes('"stats"')), 'a game\'s stats were passed on to the room');
    // only the host; not straight away again; not about someone else's device; not a room of one
    await say(sB, { t: 'stats', m: 'STAT-2', mode: 'snd', rows: [{ id: B.pid, fc: B.id, k: 40 }] });
    await say(sA, { t: 'stats', m: 'STAT-3', mode: 'snd', rows: [{ id: B.pid, fc: B.id, k: 40 }] });
    C.ok((await st(B)).snd.k === 5, 'a guest\'s report, or a second one straight after, counted');
    await tick(46000);
    await say(sA, { t: 'stats', m: 'STAT-4', mode: 'snd', rows: [{ id: Cc.pid, fc: A.id, k: 40 }] });
    C.ok((await st(A)).snd.g === 1, 'the host put someone else\'s game on their own name');
    await tick(46000, false);      // (nobody's game has said where it is for 46s: gone quiet, a dead phone, a closed tab)
    await say(sA, { t: 'stats', m: 'STAT-4b', mode: 'snd', rows: [{ id: B.pid, fc: B.id, k: 1 }] });
    C.ok((await st(B)).snd.g === 1, 'a player whose own game hasn\'t said it\'s in the room for 46s counted');
    await tick(46000);
    const sSolo = await joinTo('SOLO', 'A', A.pid), RS = roomFor('SOLO');
    await RS.room.webSocketMessage(sSolo, JSON.stringify({ t: 'stats', m: 'SOLO-1', mode: 'snd', rows: [{ id: A.pid, fc: A.id, k: 40 }] })); await sleep(30);
    C.ok((await st(A)).snd.g === 1, 'a room of one counted');
    // nonsense from the host changes nothing (and nothing breaks)
    for (const m of ['{"t":"stats"', '{"t":"stats","m":"X","mode":"snd","rows":[]}', JSON.stringify({ t: 'stats', m: 'STAT-5', mode: 'nope', rows: [{ id: B.pid, fc: B.id, k: 1 }] }), JSON.stringify({ t: 'stats', m: '../../x', mode: 'snd', rows: [{ id: B.pid, fc: B.id, k: 1 }] }),
      JSON.stringify({ t: 'stats', m: 'STAT-6', mode: '__proto__', rows: [{ id: B.pid, fc: B.id, k: 1 }] }), JSON.stringify({ t: 'stats', m: 'STAT-7', mode: 'snd', rows: { id: B.pid } }), JSON.stringify({ t: 'stats', m: 'STAT-8', mode: 'snd', rows: [null, 1, 'x', [], { id: 5, fc: 7 }] })]) {
      try { await say(sA, m); } catch (e) { C.ok(false, 'a nonsense report threw: ' + e.message); } }
    C.ok((await st(B)).snd.g === 1, 'a nonsense report counted');
    // Kick About: a match's numbers, each cut to what a match can hold, and its boards
    C.ok(JSON.parse(sA.got[0]).fives === 1, 'the welcome should say the room takes Kick About');
    await tick(46000); await say(sA, { t: 'stats', m: 'STAT-F', mode: 'fives', rows: [{ id: A.pid, fc: A.id, w: 1, gl: 3, as: 1, mg: 999, mvp: 1 }, { id: B.pid, fc: B.id, gl: 1, sv: 4, dunk: 9 }] });
    { const x = (await st(A)).fives, y = (await st(B)).fives; C.ok(x && x.g === 1 && x.w === 1 && x.gl === 3 && x.as === 1 && x.mg === 40 && x.mvp === 1 && y && y.g === 1 && !y.w && y.gl === 1 && y.sv === 4 && !('dunk' in y), `Kick About: ${JSON.stringify([x, y])}`);
      for (const [bk, v] of [['fv_w', 1], ['fv_gl', 3], ['fv_mg', 40]]) { const d = (await fr({ a: 'board', k: A.k, b: bk })).j; C.ok(d && d.ok && d.top[0] && d.top[0].v === v, `the ${bk} board: ${JSON.stringify(d).slice(0, 200)}`); } }
    // Imposter: who was who
    await tick(46000);
    await say(sA, { t: 'stats', m: 'STAT-9', mode: 'imposter', rows: [{ id: A.pid, fc: A.id, imp: 1, w: 1, ik: 3 }, { id: B.pid, fc: B.id, w: 0, jobs: 6 }, { id: Cc.pid, fc: Cc.id, w: 1, jobs: 2 }] });
    a = await st(A); b = await st(B); c = await st(Cc);
    C.ok(a.imposter && a.imposter.g === 1 && a.imposter.ig === 1 && a.imposter.iw === 1 && !a.imposter.cw && a.imposter.ik === 3, `the imposter's win: ${JSON.stringify(a.imposter)}`);
    C.ok(b.imposter && b.imposter.g === 1 && !b.imposter.cw && b.imposter.jobs === 6 && c.imposter.cw === 1, `the faithful: ${JSON.stringify([b.imposter, c.imposter])}`);
    // a ranked eat-off: games, wins, the best score
    await tick(46000);
    await say(sA, { t: 'stats', m: 'STAT-10', mode: 'eatoff', rows: [{ id: A.pid, fc: A.id, w: 1, e: 2400 }, { id: B.pid, fc: B.id, e: 99999 }] });
    a = await st(A); b = await st(B);
    C.ok(a.eatoff.g === 1 && a.eatoff.w === 1 && a.eatoff.b === 2400 && a.eatoff.e === 2400 && b.eatoff.b === 6000, `the eat-off: ${JSON.stringify([a.eatoff, b.eatoff])}`);
    // the boards and the pages
    const bd = (await fr({ a: 'board', k: B.k, b: 'sd_k' })).j;
    C.ok(bd && bd.ok && bd.top.map(r => r.u + ':' + r.v).join() === 'Ally_A:80,Bob_B:5,Cat_C:2' && bd.me && bd.me.rank === 2 && bd.n === 3 && bd.top[1].me === 1, `the kills board: ${JSON.stringify(bd)}`);
    C.ok(!JSON.stringify(bd).includes(A.pid) && !JSON.stringify(bd).includes('"kh"'), 'the board gives away a device id or a key');
    const ties = (await fr({ a: 'board', k: D.k, b: 'sd_w' })).j;
    C.ok(ties && ties.top.length === 2 && ties.top.every(r => r.rank === 1) && ties.me === null, `a tie should share first place (and someone not on it has no place): ${JSON.stringify(ties)}`);
    const pg = (await fr({ a: 'stats', k: Cc.k, u: 'bob_b' })).j, pg2 = (await fr({ a: 'stats', k: Cc.k, id: B.id })).j;
    C.ok(pg && pg.ok && pg.p.u === 'Bob_B' && pg.m.snd.k === 5 && pg.ranks.sd_k === 2 && pg.ranks.wins >= 1 && pg2 && pg2.p.u === 'Bob_B', `B's page: ${JSON.stringify(pg)}`);
    const mine = (await fr({ a: 'stats', k: D.k })).j;
    C.ok(mine && mine.ok && mine.mine === 1 && mine.p.u === '' && JSON.stringify(mine.m) === '{}', `someone with no username's own page: ${JSON.stringify(mine)}`);
    C.ok((await fr({ a: 'stats', k: D.k, u: 'nobody_here' })).st === 404 && (await fr({ a: 'board', k: B.k, b: 'nope' })).st === 400 && (await fr({ a: 'board', k: K(99), b: 'wins' })).st === 403, 'a missing name, a made-up board or an unknown key wasn\'t turned away');
    let slowed = false; for (let i = 0; i < 46 && !slowed; i++) if ((await fr({ a: 'board', k: Cc.k, b: 'wins' })).st === 429) slowed = true;
    C.ok(slowed, 'asking for boards was never slowed down');
    // from outside: /stats-in is the friends room's own, not on the open internet
    const out = await worker.fetch(new Request('https://x/stats-in', { method: 'POST', body: JSON.stringify({ mode: 'snd', rows: [{ id: B.pid, fc: B.id, k: 80 }] }) }), env, {});
    C.ok(out.status === 200 && !String(await out.text()).includes('"ok"') && (await st(B)).snd.k === 5, 'a request from outside reached /stats-in');
    // the day's cap: 60 games a day each, then nothing till tomorrow
    for (let i = 0; i < 64; i++) { await tick(46000); if (new Date(T).getUTCDate() !== 13) break; await say(sA, { t: 'stats', m: 'CAP-' + i, mode: 'squad', rows: [{ id: A.pid, fc: A.id }] }); }
    C.ok(R.room.live().length === 6, 'the room lost someone on the way: ' + R.room.live().length);
    a = await st(A); const games = Object.values(a).reduce((s, x) => s + x.g, 0);
    C.ok(games === 60, `the day's cap: ${games} games counted in a day`);
    // a rename keeps them (the next day)
    T += 24 * 3600 * 1000; await fr({ a: 'hb', k: B.k, pid: B.pid }); const rn = await fr({ a: 'name', k: B.k, u: 'Bobby_B' });
    const bd2 = (await fr({ a: 'board', k: E.k, b: 'sd_k' })).j;
    C.ok(rn.j && rn.j.u === 'Bobby_B' && bd2 && bd2.top[1] && bd2.top[1].u === 'Bobby_B' && bd2.top[1].v === 5, `a renamed player's stats: ${JSON.stringify(bd2 && bd2.top)}`);
    console.log('  server: host only, room-checked, device-checked, capped, boards, pages, the day\'s cap');
  } finally { Date.now = real; }
}

async function ownPart(C) {
  installGlobals(); const mod = await import(pathToFileURL(path.join(ROOT, 'server/worker.js')).href + '?t=' + Date.now() + 'o'), { env, roomFor } = makeEnv(mod.Room), real = Date.now; let T = Date.UTC(2026, 11, 28, 9, 0, 0), ip = 0; Date.now = () => T;
  try {
    const fr = async (b) => { const r = await mod.default.fetch(new Request('https://x/fr', { method: 'POST', body: JSON.stringify(b), headers: { 'cf-connecting-ip': '10.8.0.' + (ip++ % 250) } }), env, {}); let j = null; try { j = await r.json(); } catch (e) {} return { st: r.status, j }; }, K = (n) => ('ownkey' + n + 'x'.repeat(30)).slice(0, 24), FS = () => roomFor('__friends__').state.storage;
    const acct = async (n, u, pid = 'pidown' + n) => { const k = K(n), j = (await fr({ a: 'hb', k, c: 'chloe', pid })).j; if (u) await fr({ a: 'name', k, u }); return { k, id: j.id, pid, j }; }, Q = {}, rec = (who, n, d = 'visit' + who.id.slice(0, 3).toLowerCase().replace(/[^a-z0-9]/g, 'x'), q) => fr({ a: 'rec', k: who.k, d, q: q || (Q[d] = (Q[d] || 0) + 1), n, g: {}, w: {}, wt: {} });
    const page = async (who, m = 'salad') => ((await fr({ a: 'stats', k: who.k })).j.m || {})[m], board = async (b, who) => (await fr({ a: 'board', k: who.k, b })).j, later = (m) => { T += m * 60000; };
    const A = await acct(1, 'Ally_A'), B = await acct(2, 'Bob_B'), D = await acct(3, 'Dee_D'), E = await acct(4, 'Eve_E'), N = await acct(5, ''); C.ok(A.j.rec === 4, 'the heartbeat should say it takes ROCKET LEAGUE\'s, and GUN GAME\'s'); later(120);
    // a match on your own: on the board and the page, and nothing's written over what rooms have said
    const one = { sbp: 1, sbw: 1, sbg: 3, sba: 1, sbs: 2, sbd: 1, sbv: 1, sbb: 455 }; let r = await rec(A, one, 'visitone', 1), x = await page(A); C.ok(r.st === 200 && !r.j.no && JSON.stringify(x) === '{"g":1,"w":1,"gl":3,"as":1,"sv":2,"dm":1,"mvp":1,"b":455}', `a match on your own: ${JSON.stringify([r.j.no, x])}`);
    { const s = await FS().get('s:' + A.id); C.ok(!s.m.salad && s.o.salad.m.g === 1, `what rooms said was written over: ${JSON.stringify(s)}`); for (const [b, v] of [['sb_w', 1], ['sb_gl', 3], ['sb_sv', 2], ['sb_dm', 1], ['sb_b', 455], ['wins', 1]]) { const d = await board(b, A); C.ok(d.ok && d.top[0].u === 'Ally_A' && d.top[0].v === v && d.me.rank === 1, `the ${b} board: ${JSON.stringify(d).slice(0, 200)}`); } }
    // the same report again, and again, and nothing at all: once
    for (let i = 0; i < 6; i++) { later(3); await rec(A, one, 'visitone', 1); await rec(A, {}); } x = await page(A); C.ok(x.g === 1 && x.gl === 3, `a report sent seven times counted more than once: ${JSON.stringify(x)}`);
    // from a second phone on the same name: added up
    later(10); await rec(A, { sbp: 1, sbg: 2, sbb: 300 }, 'visittwo', 1); x = await page(A); C.ok(x.g === 2 && x.gl === 5 && x.w === 1 && x.b === 455, `two phones on one name: ${JSON.stringify(x)}`);
    // made up: not a number, not whole, below nothing, enormous, far too much for one match, goals and no match, more wins than matches, a best nobody could have had
    const was = JSON.stringify(await page(A)); for (const n of [{ sbp: -1, sbg: -5 }, { sbp: 1.5, sbg: 2.5 }, { sbp: '1', sbg: '9' }, { sbp: null, sbg: [5] }, { sbp: 1e9, sbg: 1e9, sbw: 1e9 }, { sbp: 5000, sbg: 90000 }, { sbg: 200 }, { sbw: 9 }, { sbb: 3000 }, { sbb: 99999 }, { salad: 5, 'o': { salad: { m: { g: 99 } } } }]) { later(5); const q = await rec(A, n); C.ok(q.st === 200, 'nonsense broke it: ' + q.st); } C.ok(JSON.stringify(await page(A)) === was, `made-up numbers got on the board: ${JSON.stringify(await page(A))}`);
    later(60); await rec(E, { sbp: 1, sbg: 299, sbw: 20, sbs: 250, sbb: 2990 }); x = await page(E); C.ok(x.g === 1 && x.w === 1 && x.gl === 12 && x.sv === 15, `one match with 299 goals in: ${JSON.stringify(x)}`); later(10); await rec(D, { sbp: 1, sbg: 1, sbb: 2900 }); x = await page(D); C.ok(x.gl === 1 && !x.b, `2,900 points with one goal: ${JSON.stringify(x)}`);
    // as many as it'll take: 40 a day, and no rush at midnight either
    { let d0 = 0; for (let i = 0; i < 30; i++) { later(16); await rec(B, { sbp: 8, sbw: 8, sbg: 70 }); } d0 = await page(B); C.ok(d0.g === 40 && d0.w === 40 && d0.gl <= 480, `a day of it: ${JSON.stringify(d0)}`); T = Date.UTC(2026, 11, 29, 0, 0, 30); await rec(B, {}); const m0 = (await page(B)).g; later(60); await rec(B, {}); later(60); await rec(B, {}); const m2 = (await page(B)).g; C.ok(m0 <= 80 && m2 === 80, `the next day: ${[m0, m2]}`); const S = await FS().get('s:' + B.id); C.ok(JSON.stringify(S).length < 900, 'what\'s kept should be small: ' + JSON.stringify(S).length); }
    // nobody's: no username, no account, and somebody else's name on it
    C.ok((await rec(N, one, 'visitnnn')).st === 403 && (await fr({ a: 'rec', k: K(77), d: 'visitnnn', q: 1, n: one })).st === 403, 'a match from nobody counted'); { const g = (await page(D)).g; await fr({ a: 'rec', k: E.k, id: D.id, u: 'Dee_D', code: D.id, d: 'visitxyz', q: 1, n: { sbp: 1, sbg: 2 } }); C.ok((await page(D)).g === g, 'a key put a match on somebody else\'s name'); }
    // A ROOM: the host's word and each player's own phone both say it: one match, whichever comes first
    const joinTo = async (n, pid) => (await mod.default.fetch(new Request(`https://x/room/CARS?name=${n}&pid=${pid}`, { headers: { Upgrade: 'websocket' } }), env, {})).webSocket.peer, F = await acct(6, 'Fay_F'), G = await acct(7, 'Gus_G'), sF = await joinTo('F', F.pid), sG = await joinTo('G', G.pid), R = roomFor('CARS'), here = async () => { for (const a of [F, G]) await fr({ a: 'hb', k: a.k, pid: a.pid, s: 'game', room: 'CARS' }); for (const s of [sF, sG]) await R.room.webSocketMessage(s, '{"t":"ping","c":1}'); }, say = async (s, rows, o = {}) => { await R.room.webSocketMessage(s, JSON.stringify({ t: 'stats', m: 'CARS-' + T.toString(36), mode: 'salad', rows, ...o })); await sleep(30); };
    C.ok(JSON.parse(sF.got[0]).salad === 1, 'the welcome should say the room takes ROCKET LEAGUE'); await here(); await say(sF, [{ id: F.pid, fc: F.id, w: 1, gl: 2, sv: 1, mvp: 1, pt: 300 }, { id: G.pid, fc: G.id, gl: 1, pt: 120 }]); await rec(F, { sbp: 1, sbw: 1, sbg: 2, sbs: 1, sbv: 1, sbb: 300 }); await rec(G, { sbp: 1, sbg: 1, sbb: 120 }); x = [await page(F), await page(G)]; C.ok(x[0].g === 1 && x[0].gl === 2 && x[0].b === 300 && x[1].g === 1 && x[1].gl === 1 && !x[1].w, `the room first, then the phones: ${JSON.stringify(x)}`);
    T += 55000; await here(); await rec(F, { sbp: 1, sbg: 1 }); await rec(G, { sbp: 1, sbw: 1, sbg: 4, sbb: 420 }); await say(sF, [{ id: F.pid, fc: F.id, gl: 1 }, { id: G.pid, fc: G.id, w: 1, gl: 4, pt: 420 }]); x = [await page(F), await page(G)]; C.ok(x[0].g === 2 && x[0].gl === 3 && x[1].g === 2 && x[1].gl === 5 && x[1].w === 1 && x[1].b === 420, `the phones first, then the room: ${JSON.stringify(x)}`);
    T += 50000; await here(); await rec(F, { sbp: 1, sbg: 1 }); T += 50000; await here(); C.ok((await page(F)).g === 3, 'one on your own after two in a room');
    // a room's rows made up: too big, somebody who isn't there, the same one twice, a guest saying it, the same one again straight away
    await say(sG, [{ id: G.pid, fc: G.id, w: 1, gl: 9 }]); await say(sF, [{ id: G.pid, fc: G.id, gl: 999, sv: 1e9, dm: -4, pt: 1e7, goals: 5 }, { id: G.pid, fc: G.id, gl: 5 }, { id: 'pidown1', fc: A.id, gl: 9 }, { id: 'bot', fc: 'ZZZZZZ', gl: 9 }, null, 7, { id: F.pid, fc: A.id, gl: 9 }]); await say(sF, [{ id: G.pid, fc: G.id, gl: 9 }]); x = await FS().get('s:' + G.id); C.ok(x.m.salad.g === 3 && x.m.salad.gl === 35 && x.m.salad.sv === 40 && x.m.salad.b === 3000 && !x.m.salad.dm && !x.m.salad.goals && !x.m.salad.pt, `rows made up by a room: ${JSON.stringify(x.m.salad)}`); C.ok(JSON.stringify(await page(A)) === was, 'a room put a match on somebody who wasn\'t in it');
    // KICK ABOUT, from before any of this: 25 matches in the record, 10 of them in rooms and counted. The other 15 come over by themselves, once
    { const P = await acct(8, 'Pat_P'), S = FS(); await S.put('r:' + P.id, { v: 1, n: { fvp: 25, fvw: 14, fvg: 60, fva: 12, fvm: 33, fvs: 4 }, g: {}, w: {}, wt: {}, t: {}, q: {}, at: 0 }); await S.put('s:' + P.id, { at: 5, day: '2026-12-24', dn: 10, m: { fives: { g: 10, w: 6, gl: 21, as: 9, mg: 12, mvp: 3 } } }); roomFor('__friends__').room.fr = null; later(5);
      for (let i = 0; i < 4; i++) { later(4); await rec(P, {}); } x = await page(P, 'fives'); C.ok(JSON.stringify(x) === '{"g":25,"w":14,"gl":60,"as":12,"mg":33,"mvp":3,"sv":4}', `Kick About from before: ${JSON.stringify(x)}`); const d = await board('fv_gl', P); C.ok(d.top[0].u === 'Pat_P' && d.top[0].v === 60, 'and its board: ' + JSON.stringify(d.top)); await rec(P, { fvp: 1, fvg: 2 }); C.ok((await page(P, 'fives')).g === 26 && (await page(P, 'fives')).gl === 62, 'and the next one after it'); }
    // the server starts again: all of it's still there
    { const b = JSON.stringify([await page(F), (await board('sb_gl', F)).top]); roomFor('__friends__').room.fr = null; C.ok(JSON.stringify([await page(F), (await board('sb_gl', F)).top]) === b, 'lost when the server started again'); }
    // a rude name's never taken, so never on a board; nor by somebody who's on one already
    later(26 * 60); await fr({ a: 'hb', k: A.k }); await fr({ a: 'hb', k: N.k }); for (const u of ['shithead', 'Sh1thead', 'f_u_c_k', 'FUCK3R', 'c0ck_1', 'n4z1boy', 'admin', 'M0d', 'Ronnie_Sim', 'a b', 'x', '<b>bob</b>', '__proto__']) for (const who of [N, A]) { const q = await fr({ a: 'name', k: who.k, u }); C.ok(q.st === 409 || q.st === 400, `${u} was taken: ${q.st}`); } for (const b of ['sb_w', 'sb_gl', 'fv_gl', 'wins']) for (const t of (await board(b, A)).top) C.ok(/^[A-Z][a-z]+_[A-Z]$/.test(t.u), 'on a board: ' + t.u);
    C.ok((await fr({ a: 'board', k: A.k, b: 'sb_x' })).st === 400 && (await fr({ a: 'board', k: A.k, b: 'constructor' })).st === 400, 'a made-up board');
    console.log('  own: a match alone counted once, made-up ones not, 40 a day, a room and a phone the same match, Kick About from before');
  } finally { Date.now = real; }
}

// the layout on a phone: every part of the box on the screen and inside it, nothing over anything, no words cut off
function layout() {
  const el = document.querySelector('#lb-modal .box'); if (!el) return ['no box'];
  const W = innerWidth, H = innerHeight, bad = [], R = (e) => e.getBoundingClientRect(), shown = (e) => e && e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
  const parts = [...el.children].filter(e => e.tagName !== 'STYLE' && shown(e) && R(e).height > 1);
  for (const e of parts) { const r = R(e); if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(`${e.className || e.tagName} off the screen`); }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const p = R(parts[i]), q = R(parts[j]); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) bad.push(`${parts[i].className || parts[i].tagName} over ${parts[j].className || parts[j].tagName}`); }
  for (const e of el.querySelectorAll('button, .nm, .sp-grid small, .sp-who b, .you span')) { if (!shown(e)) continue; if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis') bad.push(`"${e.textContent.trim().slice(0, 24)}" cut off`);
    const r = R(e), l = R(el.querySelector('.list')); if (e.closest('.list') && (r.right > l.right + 0.5 || r.left < l.left - 0.5)) bad.push(`"${e.textContent.trim().slice(0, 24)}" sticks out of the list`); }
  return bad;
}

async function uiPart(C, b) {
  const host = await startRoomHost(), http = host.url.replace(/^ws/, 'http');
  const frH = async (body) => { const r = await fetch(http + '/fr', { method: 'POST', body: JSON.stringify(body) }); return { st: r.status, j: await r.json().catch(() => null) }; };
  try {
    const KEY = 'statsuikey' + 'x'.repeat(20), me = (await frH({ a: 'hb', k: KEY, c: 'ronnie', pid: 'pidme0001' })).j; await frH({ a: 'name', k: KEY, u: 'Big_Ron' });
    // 24 more players, straight into the friends room (more than a board shows)
    const FR = host.rooms.get('__friends__'), S = FR.state.storage, chars = ['tommy', 'lewis', 'chloe', 'aidan', 'harry', 'ian', 'ben', 'dylan'];
    const names = ['Tommy_T', 'Lewis_L', 'Chloe_C', 'Aidan_A', 'Harry_H', 'Ian_I', 'Ben_B', 'Dylan_D', 'Noah_N', 'Ollie_O', 'Ethan_E', 'Connor_C', 'Alfie_A', 'Kebab_King', 'Pint_Pot', 'Big_Dave', 'Greggs_Fan', 'Chippy_Tea', 'Sausage_Roll', 'Gravy_Boat', 'Pie_Guy', 'Lidl_Larry', 'Bin_Man', 'Last_Orders'];
    const ids = [];
    for (const [i, u] of names.entries()) { const id = 'SZ' + 'ABCDEFGH'[i % 8] + 'X' + '2345'[i >> 3] + 'Y'; ids.push(id);
      await S.put('u:' + id, { kh: 'seed' + i, u, uAt: 0, c: chars[i % chars.length], pic: '', pid: 'pidz' + i, fr: [], inq: [], out: [], bl: [], nt: [], at: 0, seen: 0 }); await S.put('n:' + u.toLowerCase(), id);
      await S.put('s:' + id, { at: 0, day: '', dn: 0, m: { snd: { g: 30 - i, w: 20 - (i % 20), k: 300 - i * 11, d: 100 + i, hs: 40 - i, pl: 9, df: 4, as: 20, mvp: 6 }, imposter: { g: 5, cw: 3, iw: i % 3, ig: 1, ik: 2, jobs: 30 }, eatoff: { g: 4, w: i % 4, e: 9000, b: 2400 } }, o: { salad: { at: 1, day: '', n: 0, m: { g: 40 - i, w: 28 - i, gl: 131 - i * 5, as: 30 - i, sv: 44 - i, dm: 26 - i, mvp: 9, b: 1240 - i * 31 } } } }); }
    await S.put('s:' + me.id, { at: 0, day: '', dn: 0, m: { snd: { g: 12, w: 7, k: 120, d: 60, hs: 20, as: 15, pl: 5, df: 3, mvp: 4 }, imposter: { g: 6, cw: 2, iw: 1, ig: 2, ik: 3, jobs: 41 }, prophunt: { g: 6, w: 2, f: 14, sv: 5 },
      boss: { g: 3, w: 2, dmg: 5400 }, eatoff: { g: 5, w: 3, e: 9000, b: 2600 }, squad: { g: 9 }, runpub: { g: 4 }, bbq: { g: 2 } }, o: { salad: { at: 1, day: '', n: 0, m: { g: 17, w: 9, gl: 38, as: 11, sv: 14, dm: 8, mvp: 4, b: 865 } } } });
    FR.room.fr = null;      // (the friends room reads them in again)
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript((k) => { try { localStorage.setItem('rs_fk', k); localStorage.setItem('rs_pid', 'pidme0001'); } catch (e) {} }, KEY);
    await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.RSFriends && window.RSFriends.state.me.u === 'Big_Ron' && document.getElementById('lb-open'), null, { timeout: 90000 }); await sleep(1500);
    const shot = (n) => p.screenshot({ path: `${SHOTS}/stats_${n}.png` }).catch(() => {});
    const wait = (f) => p.waitForFunction(f, null, { timeout: 20000 }).then(() => true).catch(() => false);
    await p.evaluate(() => document.getElementById('lb-open').click()); await wait(() => document.querySelector('#lb-modal .seg'));
    await p.evaluate(() => document.querySelector('#lb-modal .seg [data-v="stats"]').click());
    C.ok(await wait(() => document.querySelectorAll('#lb-modal .list button.row').length >= 20), 'PLAYER STATS showed no board');
    await sleep(600); await shot('board_wins');
    // S&D's KILLS: the top 20 and you (#18 of 25)
    await p.evaluate(() => document.querySelector('#lb-modal .tabs.grp [data-g="snd"]').click()); await wait(() => document.querySelector('#lb-modal .tabs.sub [data-s="sd_k"]'));
    await p.evaluate(() => document.querySelector('#lb-modal .tabs.sub [data-s="sd_k"]').click()); await wait(() => /KILLS|kills/.test((document.querySelector('#lb-modal .list .sc') || {}).textContent || '') && /#18 of 25/.test(document.querySelector('#lb-modal .you').textContent));
    const kb = await p.evaluate(() => ({ rows: [...document.querySelectorAll('#lb-modal .list button.row')].map(r => r.querySelector('.nm').textContent + ':' + r.querySelector('.sc').textContent), me: document.querySelector('#lb-modal .row.me .nm')?.textContent, you: document.querySelector('#lb-modal .you').textContent }));
    C.ok(kb.rows.length === 20 && kb.rows[0] === 'Tommy_T:300 kills' && kb.me === 'Big_Ron' && /YOU: #18 of 25 · 120 kills/.test(kb.you), `the kills board: ${JSON.stringify(kb).slice(0, 300)}`);
    await sleep(700); await shot('board_kills'); let bad = await p.evaluate(layout); C.ok(!bad.length, 'the kills board on a phone: ' + bad.join('; '));
    // tap a name: their page
    await p.evaluate(() => document.querySelector('#lb-modal .list button.row').click()); C.ok(await wait(() => /Tommy_T/.test((document.querySelector('#lb-modal .sp-who b') || {}).textContent || '')), 'a name didn\'t open their page');
    const tp = await p.evaluate(() => ({ cards: [...document.querySelectorAll('#lb-modal .sp-card h4')].map(h => h.textContent), kills: [...document.querySelectorAll('#lb-modal .sp-grid > div')].map(d => d.textContent).find(t => /KILLS/.test(t)), seg: !!document.querySelector('#lb-modal .seg').offsetParent }));
    C.ok(tp.cards.join() === 'SEARCH & DESTROY,IMPOSTER,ROCKET LEAGUE,RANKED EAT-OFF' && tp.kills === '300KILLS#1' && !tp.seg, `their page: ${JSON.stringify(tp)}`);
    await sleep(500); await shot('page_them'); bad = await p.evaluate(layout); C.ok(!bad.length, 'a player\'s page on a phone: ' + bad.join('; '));
    // BACK, then YOUR STATS: every game's card
    await p.evaluate(() => document.querySelector('#lb-modal .sp-back').click()); C.ok(await wait(() => document.querySelectorAll('#lb-modal .list button.row').length === 20 && document.querySelector('#lb-modal .seg').offsetParent), 'BACK didn\'t go back to the board');
    await p.evaluate(() => document.querySelector('#lb-modal .you .mine').click()); C.ok(await wait(() => /Big_Ron/.test((document.querySelector('#lb-modal .sp-who b') || {}).textContent || '')), 'YOUR STATS didn\'t open your page');
    const mp = await p.evaluate(() => [...document.querySelectorAll('#lb-modal .sp-card h4')].map(h => h.textContent).join());
    C.ok(mp === 'RIVALS,SEARCH & DESTROY,IMPOSTER,PROP HUNT,ROCKET LEAGUE,BOSS FIGHT,RANKED EAT-OFF,EVERYTHING ELSE · GAMES PLAYED', 'your page\'s games: ' + mp);
    await sleep(500); await shot('page_mine'); bad = await p.evaluate(layout); C.ok(!bad.length, 'your page on a phone: ' + bad.join('; '));
    // ROCKET LEAGUE: its boards, and its card on your page
    await p.evaluate(() => { const c = [...document.querySelectorAll('#lb-modal .sp-card')].find(x => /ROCKET/.test(x.textContent)); c.scrollIntoView({ block: 'center' }); }); await sleep(300); await shot('page_rl'); { const t = await p.evaluate(() => [...[...document.querySelectorAll('#lb-modal .sp-card')].find(x => /ROCKET/.test(x.textContent)).querySelectorAll('.sp-grid > div')].map(d => d.innerText.replace(/\n+/g, ' ')).join('|')); C.ok(/^17 GAMES\|9 WINS #\d+\|38 GOALS #\d+\|11 ASSISTS\|14 SAVES #\d+\|8 DEMOS #\d+\|4 DRIVER OF THE MATCH\|865 BEST MATCH #\d+$/.test(t), 'ROCKET LEAGUE on your page: ' + t); }
    await p.evaluate(() => document.querySelector('#lb-modal .sp-back').click()); await wait(() => document.querySelector('#lb-modal .tabs.grp').offsetParent); await p.evaluate(() => document.querySelector('#lb-modal .tabs.grp [data-g="salad"]').click()); for (const [k, re] of [['sb_w', 'Tommy_T:28 wins'], ['sb_dm', 'Tommy_T:26 demos'], ['sb_b', 'Tommy_T:1,240 points'], ['sb_sv', 'Tommy_T:44 saves'], ['sb_gl', 'Tommy_T:131 goals']]) { await p.evaluate((k) => document.querySelector(`#lb-modal .tabs.sub [data-s="${k}"]`).click(), k); await wait(() => !/^Loading/.test(document.querySelector('#lb-modal .list').textContent)); const t = await p.evaluate(() => { const r = document.querySelector('#lb-modal .list button.row'); return r ? r.querySelector('.nm').textContent + ':' + r.querySelector('.sc').textContent : document.querySelector('#lb-modal .list').textContent; }); C.ok(t === re, `the ${k} board: ${t}`); } await sleep(500); await shot('board_rl'); bad = await p.evaluate(layout); C.ok(!bad.length, 'ROCKET LEAGUE\'s boards on a phone: ' + bad.join('; '));
    // and on the lobby's own SCORES page; then today's server, which hasn't got it: yours so far, off the phone
    { await p.evaluate(() => document.querySelector('#lb-modal .close').click()); await sleep(400); await p.evaluate(() => { window.LobbyUI.state.on || document.querySelector('.playbtn').click(); }); const lob = await wait(() => window.LobbyUI && document.querySelector('#lob .nav [data-a="tab:scores"]')); C.ok(lob, 'no lobby'); if (lob) { await p.evaluate(() => document.querySelector('#lob .nav [data-a="tab:scores"]').click()); await sleep(600); await p.evaluate(() => document.querySelector('#lob [data-a="board:salad"]').click()); const up = await wait(() => /131 goals/.test((document.querySelector('#lob-bd .bdr') || {}).textContent || '')); C.ok(up, 'ROCKET LEAGUE isn\'t on the SCORES page: ' + await p.evaluate(() => (document.querySelector('#lob-bd') || {}).textContent)); await sleep(600); await shot('lobby_rl'); C.ok((await p.evaluate(() => document.querySelectorAll('#lob-bd .bdr').length)) === 20, 'a board of twenty on the SCORES page');
        // (its page at every size: tests/matespages.test.mjs) its other boards; somebody's numbers off it; then today's server, which hasn't got it: yours so far, off the phone
        await p.evaluate(() => document.querySelector('#lob [data-a="sbd:sb_b"]').click()); C.ok(await wait(() => /1,240 points/.test(document.querySelector('#lob-bd').textContent)), 'BEST MATCH on the SCORES page'); await p.evaluate(() => document.querySelector('#lob [data-a="person:0"]').click()); C.ok(await wait(() => /131GOALS/.test(document.querySelector('#lob-per').textContent)), 'Tommy\'s numbers, off the board: ' + await p.evaluate(() => document.querySelector('#lob-per').textContent)); await p.evaluate(() => LobbyUI.act.back());
        await p.evaluate(async () => { const P = await import('./js/progress.js'); await P.newGame(); P.count('sbg', 7); P.count('sbp', 1); P.flush(true); }); await p.route('**/fr', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"bad"}' })); await p.evaluate(() => document.querySelector('#lob [data-a="sbd:sb_w"]').click()); C.ok(await wait(() => /no signal/i.test(document.querySelector('#lob-bd').textContent) && /7GOALS/.test(document.querySelector('#lob-bd').textContent)), 'today\'s server and ROCKET LEAGUE: ' + await p.evaluate(() => document.querySelector('#lob-bd').textContent)); await sleep(300); await shot('lobby_rl_today'); await p.unroute('**/fr');
        // told to slow down: it says so, and isn't asked again by every look at the page; a signal that goes halfway through an answer (its headers and none of its words): it gives up, never waiting for good
        let asked = 0; await p.route('**/fr', (r) => { if (/sb_sv/.test(r.request().postData())) asked++; return r.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"slow down"}' }); }); for (const k of ['sb_sv', 'sb_gl', 'sb_sv', 'sb_gl', 'sb_sv']) { await p.evaluate((k) => document.querySelector(`#lob [data-a="sbd:${k}"]`).click(), k); await sleep(250); } C.ok(await wait(() => /slow down/i.test(document.querySelector('#lob-bd').textContent)) && asked === 1, `told to slow down, it asked ${asked} times: ` + await p.evaluate(() => document.querySelector('#lob-bd').textContent)); await p.unroute('**/fr');
        await p.evaluate(() => { const st = window.setTimeout, f = window.fetch; window.setTimeout = (g, ms, ...a) => st(g, ms === 9000 || ms === 6000 ? 400 : ms, ...a); window.fetch = (u, o) => (/\/fr$/.test(u) ? Promise.resolve({ ok: true, status: 200, json: () => new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('gone')))) }) : f(u, o)); window.__own = () => { window.setTimeout = st; window.fetch = f; }; document.querySelector('#lob [data-a="sbd:sb_dm"]').click(); }); C.ok(await wait(() => /no signal/i.test(document.querySelector('#lob-bd').textContent)), 'an answer that stopped halfway: ' + await p.evaluate(() => document.querySelector('#lob-bd').innerHTML.slice(0, 120))); await p.evaluate(() => __own()); }
      await p.evaluate(() => import('./js/leaderboard.js').then(m => m.openStats())); await wait(() => /Big_Ron/.test((document.querySelector('#lb-modal .sp-who b') || {}).textContent || '')); }
    // with no stats on the server (the live one, till it's deployed): "not switched on yet"
    await p.route('**/fr', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":"bad"}' }));
    await p.evaluate(() => document.querySelector('#lb-modal .sp-back').click());
    C.ok(await wait(() => /switched on yet/.test(document.querySelector('#lb-modal .list').textContent)), 'with no stats on the server the board didn\'t say so');
    await p.unroute('**/fr');
    // reportGame's rules, and each mode's own end (their real code, on stand-ins for the game around them)
    const rg = await p.evaluate(async () => {
      const { reportGame } = await import('./js/stats.js'), out = {}, realF = window.RSFriends;
      window.RSFriends = { code: () => 'HOSTAA', state: { me: { u: 'Big_Ron' } } };      // (the host's own friends id, the same every run)
      try {
      const net = (o) => ({ status: 'on', host: true, statsOk: true, id: 'pidhost1', code: 'ROOM', players: new Map([['pidg1', { fc: 'GUESTA' }], ['pidg2', {}]]), sent: [], send(m) { this.sent.push(m); }, ...(o || {}) });
      const n1 = net(); out.ok = reportGame(n1, 'snd', [{ id: 'pidhost1', w: 1, k: 3 }, { id: 'pidg1', k: 2, d: -1 }, { id: 'pidg2', k: 9 }, { id: 'bot1', k: 4 }]); out.sent = n1.sent[0];
      out.guest = reportGame(net({ host: false }), 'snd', [{ id: 'pidg1', k: 1 }]); out.old = reportGame(net({ statsOk: false }), 'snd', [{ id: 'pidg1', k: 1 }]); out.solo = reportGame(null, 'snd', [{ id: 'x' }]); out.roam = reportGame(net(), 'roam', [{ id: 'pidg1' }]);
      sessionStorage.setItem('rs_dev', '1'); out.dev = reportGame(net(), 'snd', [{ id: 'pidg1', k: 1 }]); sessionStorage.removeItem('rs_dev');
      out.fvOld = reportGame(net(), 'fives', [{ id: 'pidg1', gl: 1 }]); out.fvNew = reportGame(net({ statsFives: true }), 'fives', [{ id: 'pidg1', gl: 1 }]);      // (Kick About: only a server that says it takes it)
      out.sbOld = reportGame(net({ statsFives: true }), 'salad', [{ id: 'pidg1', gl: 1 }]); out.sbNew = reportGame(net({ statsSalad: true }), 'salad', [{ id: 'pidg1', gl: 1 }]);
      window.__fakes = {}; out.fakes = reportGame(net(), 'snd', [{ id: 'pidg1', k: 1 }]); delete window.__fakes;
      window.RSFriends.state.me.u = ''; const n2 = net(); reportGame(n2, 'snd', [{ id: 'pidhost1', k: 3 }, { id: 'pidg1', k: 2 }]); out.noname = n2.sent[0]; window.RSFriends.state.me.u = 'Big_Ron';
      // the modes' own ends
      const cap = () => { const n = net(); n.players.set('pidg2', { fc: 'GUESTB' }); return n; };
      const { SearchDestroy } = await import('./js/snd.js'), { Imposter } = await import('./js/imposter.js'), { PropHunt } = await import('./js/prophunt.js'), { Director } = await import('./js/modes.js');
      const sd = { net: cap(), win: 2, H: { sc: { R: 2, B: 1 }, stats: { pidhost1: { k: 4, d: 1, as: 1, hs: 2, dmg: 300, pl: 1, df: 0, pk: 0, w: 0, mvp: 1 }, pidg1: { k: 1, d: 3, as: 0, hs: 0, dmg: 90, pl: 0, df: 1, pk: 0, w: 0, mvp: 0 }, bot1: { k: 2, d: 1, as: 0, hs: 0, dmg: 50, pl: 0, df: 0, pk: 0, w: 0, mvp: 0 } } },
        F: new Map([['pidhost1', { team: 'R' }], ['pidg1', { team: 'B' }], ['bot1', { team: 'B' }]]), send() {}, stat: SearchDestroy.prototype.stat };
      SearchDestroy.prototype.hostOver.call(sd); out.snd = sd.net.sent[0];
      const im = { net: cap(), roles: { imps: ['pidg1'] }, players: new Map([['pidhost1', { id: 'pidhost1', done: new Set([1, 2]) }], ['pidg1', { id: 'pidg1', done: new Set() }], ['pidg2', { id: 'pidg2', done: new Set([1]), killedBy: 'pidg1' }]]), send() {} };
      Imposter.prototype.hostWin.call(im, 'imposter', 'test'); out.imp = im.net.sent[0];
      const ph = { net: cap(), H: { tot: { pidhost1: 40, pidg1: 90, pidg2: 10 }, stats: { pidhost1: { finds: 2, wrong: 0, taunts: 0, hidden: 0, survived: 1 }, pidg1: { finds: 5, wrong: 1, taunts: 2, hidden: 30, survived: 2 } } }, roster: () => [{ id: 'pidhost1' }, { id: 'pidg1' }, { id: 'pidg2' }], send() {}, stat: PropHunt.prototype.stat };
      PropHunt.prototype.hostOver.call(ph); out.ph = ph.net.sent[0];
      const dir = (mode, boss) => { const n = cap(); return { mp: { on: true, host: true, net: n }, mode, fullMode: mode, boss }; };
      const bo = dir('boss', { be: { bp: null }, result: { won: true }, stats: { dmg: 800 }, players: new Map([['pidg1', { dmg: 300 }], ['pidg2', { dmg: 0 }]]) }); Director.prototype.statsEnd.call(bo); out.boss = bo.mp.net.sent[0];
      const rp = dir('runpub3'); Director.prototype.statsEnd.call(rp); out.runpub = rp.mp.net.sent[0];
      const sn = dir('snd'); Director.prototype.statsEnd.call(sn); out.sndTwice = sn.mp.net.sent.length;
      } finally { window.RSFriends = realF; }
      return JSON.parse(JSON.stringify(out));
    });
    const rows = (m) => (m && m.rows ? m.rows.map(r => Object.entries(r).map(([k, v]) => k + v).join('')).join('|') : String(m));
    C.ok(rg.ok && rg.sent && rg.sent.t === 'stats' && rg.sent.mode === 'snd' && /^ROOM-/.test(rg.sent.m) && rows(rg.sent) === 'idpidhost1fcHOSTAAw1k3|idpidg1fcGUESTAk2', `reportGame (only players with a username, the numbers kept): ${JSON.stringify(rg.sent)}`);
    C.ok(rg.sbOld === false && rg.sbNew === true, `ROCKET LEAGUE: an older server was sent it, or one that takes it wasn't: ${rg.sbOld} ${rg.sbNew}`); C.ok(rg.fvOld === false && rg.fvNew === true, `Kick About: an older server was sent it, or one that takes it wasn't: ${rg.fvOld} ${rg.fvNew}`);
    C.ok(!rg.guest && !rg.old && !rg.solo && !rg.roam && !rg.dev && !rg.fakes && rows(rg.noname) === 'idpidg1fcGUESTAk2', `reportGame sent from a guest / an old server / no room / free roam / developer mode / fake players, or a host with no username: ${JSON.stringify(rg)}`);
    C.ok(rows(rg.snd) === 'idpidhost1fcHOSTAAw1k4d1hs2as1pl1mvp1|idpidg1fcGUESTAk1d3df1', `S&D's end (the bot has no username): ${rows(rg.snd)}`);
    C.ok(rows(rg.imp) === 'idpidhost1fcHOSTAAjobs2|idpidg1fcGUESTAimp1w1ik1|idpidg2fcGUESTBjobs1', `Imposter's end: ${rows(rg.imp)}`);
    C.ok(rows(rg.ph) === 'idpidhost1fcHOSTAAf2sv1|idpidg1fcGUESTAw1f5sv2|idpidg2fcGUESTB', `Prop Hunt's end: ${rows(rg.ph)}`);
    C.ok(rows(rg.boss) === 'idpidhost1fcHOSTAAw1dmg800|idpidg1fcGUESTAw1dmg300|idpidg2fcGUESTBw1' && rg.boss.mode === 'boss', `the boss fight's end: ${rows(rg.boss)}`);
    C.ok(rg.runpub && rg.runpub.mode === 'runpub' && rows(rg.runpub) === 'idpidhost1fcHOSTAA|idpidg1fcGUESTA|idpidg2fcGUESTB' && rg.sndTwice === 0, `a game played / S&D counted twice: ${JSON.stringify([rg.runpub, rg.sndTwice])}`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    console.log('  ui: board, kills, a page, your page, not switched on, reportGame, the modes\' ends');
    await p.context().close();
  } finally { await host.close(); }
}

async function rlPart(C, b) {
  const host = await startRoomHost(), http = host.url.replace(/^ws/, 'http'), frH = async (body) => (await fetch(http + '/fr', { method: 'POST', body: JSON.stringify(body) })).json().catch(() => null), k = 'rlsolokey' + 'x'.repeat(18);
  try {
    const me = (await frH({ a: 'hb', k, c: 'ronnie', pid: 'pidrlsolo1' })).id; await frH({ a: 'name', k, u: 'Solo_Sal' }); const p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a), till = (f, a) => p.waitForFunction(f, a, { timeout: 25000, polling: 60 }).then(() => true, () => false), kept = async () => ((await host.rooms.get('__friends__').state.storage.get('s:' + me)) || {}), on = async (f) => { for (let i = 0; i < 40; i++) { const s = await kept(); if (f(s)) return s; await sleep(250); } return kept(); };
    await p.addInitScript(([k]) => { try { localStorage.setItem('rs_fk', k); localStorage.setItem('rs_pid', 'pidrlsolo1'); if (!localStorage.getItem('rs_salad_locker')) localStorage.setItem('rs_salad_locker', JSON.stringify({ t: { m: 4, w: 1, s: 3, a: 2, d: 1, f: 40 }, by: { ronnie: { m: 4, w: 1 } } })); } catch (e) {} }, [k]);
    await startGame(p, { place: 'bowl', mode: 'salad', extra: '&relay=' + encodeURIComponent(host.url) }); C.ok(await till(() => window.RSFriends && RSFriends.state.recV >= 3 && RSFriends.state.me.u === 'Solo_Sal' && RS.director.fives && RS.director.fives.state === 'garage'), 'not signed in, in the garage');
    // practice first: goals and all, it's nobody's business
    await F(() => RS.director.fives.act('practice')); await till(() => RS.director.fives.state === 'match'); await F(() => { const f = RS.director.fives; Object.assign(f.match.ball, { x: 0, y: 2, z: -49, vz: -20 }); for (let i = 0; i < 90; i++) f.update(1 / 60); f.act('garage'); });
    const play = (st, score) => F(async ([st, score]) => { const f = RS.director.fives, T = (q) => new Promise(r => { const i = setInterval(() => { if (q()) { clearInterval(i); r(); } }, 30); }); f.act('opt', 'n=1'); f.act('car', 'ronnie'); f.act('go'); await T(() => f.state === 'match'); const m = f.match; for (let i = 0; i < 400 && m.phase !== 'play'; i++) f.update(1 / 60); Object.assign(m.cars[0].st, st); m.score = score; m.clock = 0.01; Object.assign(m.ball, { x: 15, y: 0.93, z: 15, vx: 0, vy: 0, vz: 0 }); for (let i = 0; i < 1500 && f.state !== 'full'; i++) { f.update(1 / 60); if (f.state === 'podium' && f.st > 1) f.act('full'); } return [f.state, m.phase, (document.querySelector('#fv .lkn') || {}).innerText]; }, [st, score]);
    let r = await play({ goals: 3, assists: 0, saves: 1, demos: 2, points: 480 }, [3, 1]); C.ok(r[0] === 'full' && /TROPHY/.test(r[2]) && /NO BRAKES NEEDED/.test(r[2]), `full time, and its trophy: ${JSON.stringify(r)}`); await sleep(400); await p.screenshot({ path: `${SHOTS}/stats_rl_full.png` }).catch(() => {});
    for (const [w, h] of [[320, 568], [844, 390], [1280, 720]]) { await sized(p, w, h); await sleep(300); const o = await F(() => { const R = (e) => e.getBoundingClientRect(), k = document.querySelector('#fv .lkn'), a = R(k), bad = []; if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) bad.push('off the screen'); for (const e of document.querySelectorAll('#fv button, #fv .two h2, #fv .car, #fv h1')) { const b = R(e); if (b.width && !k.contains(e) && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5) bad.push('on ' + (e.textContent || e.className).slice(0, 30)); } for (const e of document.querySelectorAll('#fv .two .cr1 b')) if (R(e).height > 20) bad.push('a name in two: ' + e.textContent); for (const e of k.querySelectorAll('*')) if (R(e).right > a.right + 1 || R(e).bottom > a.bottom + 1) bad.push('out of its box: ' + (e.textContent || e.className)); return bad; }); C.ok(!o.length, `the trophy on the full time page at ${w}x${h}: ${o.join('; ')}`); await p.screenshot({ path: `${SHOTS}/stats_rl_full_${w}.png` }).catch(() => {}); } await sized(p, 390, 844);
    await F(async () => { const P = await import('./js/progress.js'); await P.push(); });      // (by itself it goes within 45 s: that's how far apart they're kept)
    let s = await on(x => x.o && x.o.salad.m.g === 5), m = s.o && s.o.salad.m; C.ok(m && m.g === 5 && m.w === 2 && m.gl === 3 && m.sv === 4 && m.dm === 3 && m.as === 2 && m.b === 480 && m.mvp === 1, `a match on your own and the four from before, on the server: ${JSON.stringify(s)}`);
    // the next one's only itself, and what was there from before never comes again, whatever's sent
    r = await play({ goals: 0, assists: 0, saves: 2, demos: 0, points: 150 }, [0, 2]); await F(async () => { const P = await import('./js/progress.js'); for (let i = 0; i < 3; i++) await P.push(); }); s = await on(x => x.o && x.o.salad.m.g === 6); m = s.o.salad.m; C.ok(m.g === 6 && m.w === 2 && m.gl === 3 && m.sv === 6 && m.b === 480, `a second one, lost: ${JSON.stringify(m)}`);
    const q = await F(async () => { const P = await import('./js/progress.js'), f = RS.director.fives, sent = [], RF = window.RSFriends, net = { status: 'on', host: true, statsOk: true, statsSalad: true, id: 'h1', code: 'ROOM', players: new Map([['g1', { fc: 'GUESTA' }]]), send(x) { sent.push(x); } }, ca = (side, st) => ({ side, st: { goals: 0, assists: 0, saves: 0, demos: 0, points: 0, ...st } }); const cars = []; cars[0] = ca(0, { goals: 2, points: 260 }); cars[1] = ca(0, { goals: 1, points: 900 }); cars[5] = ca(1, { goals: 1, saves: 3, demos: 1, points: 310 }); const seats = Array(10).fill(null); seats[0] = 'h1'; seats[5] = 'g1';
      window.RSFriends = { code: () => 'HOSTAA', state: { me: { u: 'X' } } }; const o = { room: true, host: true, N: { seats }, match: { cars, score: [3, 1] }, g: { net } }; f.report.call(o); f.report.call({ ...o, host: false }); f.report.call({ ...o, room: false }); window.RSFriends = RF; return [P.rec().n.sbp, sent.length, sent[0] && sent[0].mode, sent[0] && sent[0].rows.map(r => Object.entries(r).map(([k, v]) => k + v).join(' ')).join(' | ')]; });
    C.ok(q[0] === 6 && q[1] === 1 && q[2] === 'salad' && q[3] === 'idh1 fcHOSTAA w1 gl2 pt260 | idg1 fcGUESTA gl1 sv3 dm1 pt310', `what a room's host sends: ${JSON.stringify(q)}`); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | ')); console.log('  rl: a match alone and the four from before it on the server, once; practice isn\'t'); await p.context().close();
  } finally { await host.close(); }
}

async function gamePart(C, b) {
  const host = await startRoomHost(), http = host.url.replace(/^ws/, 'http');
  const frH = async (body) => { const r = await fetch(http + '/fr', { method: 'POST', body: JSON.stringify(body) }); return { st: r.status, j: await r.json().catch(() => null) }; };
  try {
    const who = [['statsgamekeyh' + 'x'.repeat(14), 'pidhst0001', 'Host_Hal'], ['statsgamekeyg' + 'x'.repeat(14), 'pidgst0001', 'Guest_Gus']], acc = [];
    for (const [k, pid, u] of who) { const j = (await frH({ a: 'hb', k, c: 'chloe', pid })).j; await frH({ a: 'name', k, u }); acc.push(j.id); }
    const H = await newPage(b, { width: 900, height: 600 }), G = await newPage(b, { width: 390, height: 844, mobile: true });
    for (const [q, [k, pid]] of [[H, who[0]], [G, who[1]]]) { await q.addInitScript(([k2, p2]) => { try { localStorage.setItem('rs_fk', k2); localStorage.setItem('rs_pid', p2); } catch (e) {} }, [k, pid]);
      await q.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); }
    for (const q of [H, G]) await q.waitForFunction(() => window.RSFriends && window.RSFriends.code() && window.RSFriends.state.me.u, null, { timeout: 90000 });
    const ev = (q, f, a) => q.evaluate(f, a), cl = (q, s) => ev(q, (s) => document.querySelector(s).click(), s);
    const join = async (q, ch, code) => { await cl(q, '.playbtn'); await sleep(400); await cl(q, '#pick-multi'); await sleep(400);
      await ev(q, (c) => document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(), ch); await cl(q, '#char-next'); await sleep(400);
      if (!code) { await cl(q, '#mp-host2'); await q.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 }); return ev(q, () => ronnieMP.net.code); }
      await ev(q, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await q.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 }); };
    const code = await join(H, 'lewis'); await join(G, 'chloe', code);
    C.ok(await H.waitForFunction((g) => { const p = ronnieMP.net.players.get(g); return p && p.fc; }, who[1][1], { timeout: 20000 }).then(() => true).catch(() => false), 'the host never learnt the guest\'s friends id');
    await cl(H, '#room-go'); await sleep(400); await ev(H, () => document.querySelector('.scene[data-id="pub"]').click()); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(H, () => { document.querySelector('.flip[data-id="eatoff"]').click(); document.querySelector('#mode-grid .mp-step [data-v="bulkoffr"]').click(); }); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
    await ev(G, () => { const m = window.ronnieMP; if (m && m.net && m.role === 'join' && !m.ready) document.querySelector('#room-ready').click(); }); await sleep(1500); await cl(H, '#go');
    for (const q of [H, G]) { await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 240000 }); await ev(q, () => document.getElementById('play-flat').click()); }
    for (const q of [H, G]) await q.waitForFunction(() => RS.director.mode === 'bulkoffr' && RS.director.running && RS.director.timeLeft > 5, null, { timeout: 120000 }).catch(() => {});      // (both eat-offs going: a slow game starting late would wipe its score)
    await sleep(1500);
    await ev(G, () => { RS.director.stats.bulk = 180; }); C.ok(await H.waitForFunction(() => { const L = RS.director.rkLive; return L && [...L.values()].some(r => r.s >= 180); }, null, { timeout: 180000 }).then(() => true, () => false), 'the guest\'s score never reached the host as they played');      // (it comes in as they go in a real one: ended before it had, on a slow machine, the host won)
    await ev(H, () => { RS.director.stats.bulk = 140; RS.director.timeLeft = 0.1; });
    const FS = () => host.rooms.get('__friends__').state.storage;
    let got = null; for (let i = 0; i < 240 && !got; i++) { await sleep(1000); /* (two whole games on a slow machine: its host was only just over at 60 s) */ const a = await FS().get('s:' + acc[0]), g = await FS().get('s:' + acc[1]); if (a && g) { got = [a.m, g.m]; console.log(`  game: saved ${i + 1} s after its time was up`); } }
    C.ok(got && got[0].eatoff && got[0].eatoff.g === 1 && !got[0].eatoff.w && got[1].eatoff && got[1].eatoff.g === 1 && got[1].eatoff.w === 1 && got[1].eatoff.b === 180, `the ranked eat-off's stats: ${JSON.stringify(got)}; ${JSON.stringify({ kept: [await FS().get('s:' + acc[0]), await FS().get('s:' + acc[1])].map(x => x && x.m), pages: await Promise.all([H, G].map(q => ev(q, () => ({ m: RS.director.mode, run: RS.director.running, left: RS.director.timeLeft, over: document.body.classList.contains('gameover'), bulk: RS.director.stats.bulk, st: ronnieMP.net && ronnieMP.net.status, host: ronnieMP.net && ronnieMP.net.isHost, fc: ronnieMP.net && [...ronnieMP.net.players.values()].map(p => [p.id, p.fc]) })).catch(e => String(e).slice(0, 80)))) })}`);
    const bd = (await frH({ a: 'board', k: who[0][0], b: 'eo_w' })).j;
    C.ok(bd && bd.top && bd.top[0] && bd.top[0].u === 'Guest_Gus' && bd.me === null, `the eat-off wins board after a real game: ${JSON.stringify(bd)}`);
    C.ok(!H.errors.length && !G.errors.length, 'page errors: ' + [...H.errors, ...G.errors].slice(0, 3).join(' | '));
    console.log('  game: a real ranked eat-off in a room counted for both usernames');
  } finally { await host.close(); }
}

// the host's end of a ranked eat-off with a phone that's gone quiet: the real rankedEnd, a made-up room, the clock moved on
async function endPart(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  let sent = null; await p.route(/\/rank$/, (r) => { sent = JSON.parse(r.request().postData()); return r.fulfill({ contentType: 'application/json', body: 'null', headers: { 'access-control-allow-origin': '*' } }); });
  await p.goto('http://game.local/index.html', { timeout: 60000, waitUntil: 'domcontentloaded' });
  const r = await p.evaluate(async () => {
    const { Director } = await import('./js/modes.js'); const shown = [], out = [], wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const net = { id: 'hostpid001', name: 'Hal', char: 'lewis', host: true, on: {}, send: (m) => out.push(m), players: new Map(['quietpid01', 'olderpid01', 'quickpid01'].map((id) => [id, { id, char: 'chloe' }])) };
    const d = Object.assign(Object.create(Director.prototype), { mp: { on: true, net }, stats: { bulk: 140 }, showRanked: (rows) => shown.push(rows) }); d.rankedWire();
    net.on.rkL({ s: 180, pid: 'quietacc', c: 'harry' }, { id: 'quietpid01', name: 'Quiet' });
    net.on.rkL({ s: 90 }, { id: 'olderpid01', name: 'Older' });      // (an older version: no pid)
    net.on.rkL({ s: 20 }, { id: 'quickpid01', name: 'Quick' }); net.on.rkL({ s: 999 }, { id: 'leftpid001', name: 'Left' });
    const real = performance.now.bind(performance); let skip = 0; performance.now = () => real() + skip;
    d.rankedEnd(140); net.on.rk({ s: 25, pid: 'quickpid01', n: 'Quick', c: 'ben' }, { id: 'quickpid01' });
    skip = 9000; await wait(600); const early = shown.length; skip = 10100; await wait(900);
    net.on.rk({ s: 500, pid: 'quietacc', n: 'Quiet', c: 'harry' }, { id: 'quietpid01' }); await wait(600); performance.now = real;
    return { early, shown: shown.length, rows: (shown[0] || []).map((x) => `${x.place}.${x.n}:${x.s}`).join(' '), results: out.filter((m) => m.t === 'rkres').length };
  });
  C.ok(r.early === 0 && r.shown === 1 && r.results === 1 && r.rows === '1.Quiet:180 2.Hal:140 3.Older:90 4.Quick:25', `a quiet phone in the ranked result: ${JSON.stringify(r)}`);
  C.ok(sent && sent.rows.map((x) => x.pid).filter((id) => /pid0|acc/.test(id)).sort().join() === 'olderpid01,quickpid01,quietacc' && sent.rows.length === 4, `what went for the ratings: ${JSON.stringify(sent)}`);
  await p.context().close();
}

export default async function () {
  const C = checker('stats');
  if (ONLY.includes('server')) await serverPart(C); if (ONLY.includes('own')) await ownPart(C);
  if (['ui', 'rl', 'game', 'end'].some(k => ONLY.includes(k))) { const b = await launch(); try { if (ONLY.includes('end')) await endPart(C, b); if (ONLY.includes('ui')) await uiPart(C, b); if (ONLY.includes('rl')) await rlPart(C, b); if (ONLY.includes('game')) await gamePart(C, b); } finally { await b.close(); } }
  return C.fails;
}
