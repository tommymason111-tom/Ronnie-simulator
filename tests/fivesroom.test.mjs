// 5-A-SIDE IN A ROOM, for real: two pages in one room on a local room server (docs/fives.md). The host picks, everybody lands in the
// same line-up and the same match, each in a shirt of their own on opposite sides; both screens agree on the score, the clock and
// (near enough) the ball; the joiner's stick moves the joiner's man on the host's screen; a goal's a goal on both. Then the host
// leaves mid-match: the joiner takes it over and it plays on from the same score. SHOTS=dir keeps pictures
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const SHOTS = process.env.SHOTS || '';
const look = (p) => ev(p, () => { const f = window.RS && RS.director && RS.director.fives, m = f && f.match; return f ? { st: f.state, me: f.me, side: f.side, host: f.host, ph: m && m.phase, t: m && +m.t.toFixed(2), clock: m && +m.clock.toFixed(1), score: m && m.score.slice(), ids: m && m.men.map(q => q.id).join(), ball: m && [m.ball.x, m.ball.z].map(v => +v.toFixed(2)), men: m && m.men.map(q => [+q.x.toFixed(2), +q.z.toFixed(2)]) } : null; }).catch(e => ({ err: String(e).slice(0, 80) }));
const till = (p, f, a, t = 60000) => p.waitForFunction(f, a, { timeout: t, polling: 200 }).then(() => true, () => false);
export default async function () {
  const C = checker('fivesroom'), host = await startRoomHost(), b = await launch(); let H, G;
  try {
    [H, G] = await Promise.all([newPage(b, { width: 390, height: 844, mobile: true }), newPage(b, { width: 390, height: 844, mobile: true })]);
    await Promise.all([openMenu(H, host.url), openMenu(G, host.url)]); const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(800);
    // the lobby's ROOM OPTIONS has this game's own
    await ev(H, () => { for (const [k, v] of [['fvmin', '2'], ['fvlev', '3'], ['fvrain', 'on'], ['fvscr', 'off'], ['fvsid', 'keep']]) { const b = document.querySelector(`#room-opts [data-ok="${k}"][data-ov="${v}"]`); if (!b) throw new Error('no ' + k + ' in the room\'s options'); b.click(); } });
    await pickGame(H, 'cage', 'fives'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G);
    C.ok(await till(H, () => RS.director.fives && RS.director.fives.state === 'pick'), `the host never got to the sides: ${JSON.stringify(await look(H))}`); C.ok(await till(G, () => RS.director.fives && RS.director.fives.state === 'wait'), `the joiner isn't waiting for the sides: ${JSON.stringify(await look(G))}`);
    // ...the sides screen has them, dusk picked there goes to the room, and KEEP's lit
    { const o = await ev(H, () => { const f = RS.director.fives, a = [f.o.mins, f.o.level, f.o.rain, f.o.scran, f.o.dusk, f.how]; document.querySelector('#fv [data-a="sky"]').click(); const k = document.querySelector('#fv [data-a="how:keep"]'); return JSON.stringify([a, k.disabled, k.classList.contains('on'), __roomOpts.fvsky, localStorage.getItem('rs_fives')]); });
      C.ok(o === '[[2,3,true,false,false,"keep"],false,true,"dusk",null]', `the room's options on the sides screen: ${o}`); C.ok(await till(G, () => __roomOpts.fvsky === 'dusk' && __roomOpts.fvmin === '2', null, 5000), 'the joiner wasn\'t told of them'); }
    await ev(H, () => RS.director.fives.act('kick'));
    const on = await Promise.all([H, G].map(p => till(p, () => { const f = RS.director.fives; return f && f.state === 'match' && f.match.phase === 'play'; }, null, 60000))); C.ok(on[0] && on[1], `they aren't both playing: ${JSON.stringify([await look(H), await look(G)])}`); if (!on[0] || !on[1]) return C.fails;
    await sleep(1500); const [a, c] = await Promise.all([look(H), look(G)]); C.ok(a.ids === c.ids, `not the same ten: ${a.ids} / ${c.ids}`); for (const p of [H, G]) { const o = await ev(p, () => { const f = RS.director.fives, o = f.info_.opts; return [o.mins, o.level, o.rain, o.scran, o.dusk, f.match.len].join(); }); C.ok(o === '2,3,true,false,true,60', `${p === H ? 'the host' : 'the joiner'}'s match was given ${o}`); } C.ok(a.me >= 0 && c.me >= 0 && a.side !== c.side, `their shirts: ${a.me} and ${c.me}`); C.ok(Math.abs(a.clock - c.clock) < 1.2, `the clocks: ${a.clock} / ${c.clock}`);
    if (SHOTS) for (const [n, p] of [['host', H], ['guest', G]]) await p.screenshot({ path: `${SHOTS}/fivesroom_${n}.png` });
    // the ball on both screens, a few looks: the joiner's a moment behind, never somewhere else altogether
    const d = []; for (let i = 0; i < 6; i++) { const [x, y] = await Promise.all([look(H), look(G)]); d.push(Math.hypot(x.ball[0] - y.ball[0], x.ball[1] - y.ball[1])); await sleep(350); } d.sort((x, y) => x - y); C.ok(d[2] < 4, `the ball's ${d.map(v => v.toFixed(1)).join(', ')} m apart on the two screens`);
    // the joiner's stick: held one way, their man goes that way on the host's screen
    // (the bots are playing too: a goal of theirs just then has everybody standing about, so it's asked again once play's on. And whoever takes a kick-off or a free kick stands over the ball till it's
    // played, stick or no stick: it's asked of somebody who can run)
    const inPlay = () => till(H, (s) => { const m = RS.director.fives.match; return m.phase === 'play' && !m.busy(m.men[s]) && !(m.calm > 0); }, c.me, 20000), how = () => Promise.all([H, G].map(p => ev(p, (s) => { const f = RS.director.fives, m = f.match, q = m.men[s], u = f.N.held[s]; return `${m.phase} t${m.t.toFixed(1)} ${q.act} down${(+q.down).toFixed(1)} out${+q.out || 0} own${m.ball.owner} stick${u ? [u.mx, u.mz].map(v => +v.toFixed(1)) : '-'}`; }, c.me))).then(l => l.join(' / ')), goals = () => ev(H, () => { const m = RS.director.fives.match; return m.score[0] + m.score[1]; }); let g0, g1, h0, h1, far = 0;
    for (let go = 0; go < 3 && far <= 0.8; go++) { await inPlay(); g0 = (await look(H)).men[c.me]; const dir = g0[0] > 0 ? -1 : 1; await ev(G, (x) => { const f = RS.director.fives; window.__hold = setInterval(() => { f.C.x = x; f.C.y = 0; f.C.last = performance.now(); }, 30); }, dir); h0 = await how(); await sleep(1600); h1 = await how();
      g1 = (await look(H)).men[c.me]; await ev(G, () => { clearInterval(window.__hold); RS.director.fives.C.x = 0; }); far = Math.abs(g1[0] - g0[0]) + Math.abs(g1[1] - g0[1]); }
    C.ok(far > 0.8, `the joiner's man never moved on the host's screen: ${g0} -> ${g1} (host / joiner: ${h0} -> ${h1})`);
    // a goal
    await inPlay(); const had = await goals(); await ev(H, () => { const m = RS.director.fives.match, k = m.ball; m.phase = 'play'; k.owner = -1; k.x = 0; k.y = 0.4; k.z = -13.4; k.vx = 0; k.vy = 0; k.vz = -15; m.last = 2; m.men[5].x = 6; }); const sc = await Promise.all([H, G].map(p => till(p, (n) => { const m = RS.director.fives.match; return m.score[0] + m.score[1] > n; }, had, 8000))); const [s1, s2] = await Promise.all([look(H), look(G)]); C.ok(sc[0] && sc[1] && s1.score.join() === s2.score.join(), `the score: ${s1.score} / ${s2.score}`);
    // who scored: the host's list, the same on both, and all of it for somebody who missed one (rubbish, or somebody who isn't the host, changes nothing)
    { const L = (p) => ev(p, () => { const f = RS.director.fives; return JSON.stringify([f.goals.map(g => [g.side, g.slot, g.own, g.at]), f.scorers(f.match.score)]); }); const one = await L(H); await ev(G, () => { const f = RS.director.fives; f.goals = []; for (const g of [[[0, 99, 0, "1'"]], 'x', [[0, 1, 0, '<b>']], [null]]) f.hearGoals({ f: f.g.net.hostId, g }); f.hearGoals({ f: 'somebody', g: [[0, 1, 0, "1'"]] }); }); const none = await L(G); await ev(H, () => RS.director.fives.tellGoals()); await sleep(500); const two = await L(G);
      C.ok(JSON.parse(one)[0].length >= 1 && JSON.parse(none)[0].length === 0 && two === await L(H) && JSON.parse(two)[0].length === await goals(), `who scored: ${one} / missed it: ${none} / told: ${two}`); }
    // the host's gone: the joiner has the match, and it goes on
    await H.close(); H = null; const took = await till(G, () => { const f = RS.director.fives; return f && f.host; }, null, 90000), t0 = await look(G); await sleep(4000); const t1 = await look(G); C.ok(took && t1.host && t1.t > t0.t + 1.5 && t1.score.join() === s2.score.join() || (took && t1.score[0] + t1.score[1] >= s2.score[0] + s2.score[1] && t1.t > t0.t + 1.5), `after the host left: ${JSON.stringify([took, t0, t1]).slice(0, 400)}`);
    { const o = await ev(G, () => { const f = RS.director.fives; return [f.o.mins, f.o.level, f.o.dusk, f.how].join(); }); C.ok(o === '2,3,true,keep', `the new host carries on with ${o}`); }
    // AGAIN: KEEP has the same two sides, SHUFFLE deals them out afresh, PICK goes back to the sides first
    { const o = await ev(G, () => { const f = RS.director.fives, S = () => f.sides.flat().join() + f.shirts.join(), go = (h) => { f.how = h; f.act('again'); return f.state; }; const a = S(), k = [go('keep'), S() === a]; let ch = false; for (let i = 0; i < 4 && !ch; i++) { go('shuffle'); ch = S() !== a; } return [...k, ch, go('pick'), f.sides.flat().every(Boolean)].join(); }); C.ok(o === 'line,true,true,pick,true', `AGAIN: ${o}`); }
    for (const p of [G]) C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); await (host.stop ? host.stop() : host.close && host.close()); }
  return C.fails;
}
