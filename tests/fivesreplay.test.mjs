// KICK ABOUT: A GOAL'S REPLAY IN A ROOM (js/fives/index.js startReplay ... shown), two real pages on a local room server: everybody sees it, together, and the match
// goes on under it the same on both. One of them's had enough: only theirs ends, and it says who it's waiting for; both have: the kick-off. The host goes
// in the middle of one: the other takes it over and it plays on. Rubbish and somebody who isn't the host start nothing. SHOTS=dir keeps pictures
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
const SHOTS = process.env.SHOTS || '', till = (p, f, a, t = 20000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }).then(() => true, () => false);
const see = (p) => ev(p, () => { const f = RS.director.fives, m = f.match; return { ph: m.phase, pt: +m.pt.toFixed(1), re: !!f.replay, v: !!(f.view && f.view.replaying), show: f.show && [f.show.n, f.show.of, f.show.mine], hint: document.querySelector('#fv .fv-hint').textContent, score: m.score.join('-'), clock: +m.clock.toFixed(1), men: m.men.map(q => [q.x, q.z]) }; });
// (sums only: every kick and save that's coming is on the tape, when and where it was, or a replayed save has no hands on the ball)
async function tape(C) {
  const [{ Match }, { Tape }, { CARDS }] = await Promise.all(['sim', 'replay', 'data'].map(f => import(`../js/fives/${f}.js`))), I = Object.keys(CARDS), m = new Match({ seed: 3, sides: [0, 1].map(s => Array.from({ length: 6 }, (_, i) => I[(s * 6 + i) % I.length])), opts: { mins: 4, level: 1 } }), T = new Tape(), R = [], n = { strike: 0, save: 0 }, lost = { strike: 0, save: 0 }; let late = 0, off = 0, cut = 0;
  for (let k = 0; k < 14000 && m.phase !== 'full'; k++) { m.step(); T.rec(1 / 60, m); R.push([T.at, m.men.map(w => { for (const q in n) if (w[q]) return [q, w[q].in, w[q].x, w[q].z]; return null; }), m.phase === 'play' ? [m.ball.x, m.ball.y, m.ball.z] : null]); if (R.length > 300) R.shift();
    if (k % 300 === 299 && T.c >= 110) for (const [t, s, q] of R.slice(5, -5)) { const g = T.see(t, m); if (q) cut = Math.max(cut, Math.hypot(g.ball.x - q[0], g.ball.y - q[1], g.ball.z - q[2])); s.forEach((c, i) => { if (!c) return; n[c[0]]++; const S = g.men[i][c[0]]; if (!S) { lost[c[0]]++; return; } late = Math.max(late, Math.abs(S.in - c[1])); off = Math.max(off, Math.hypot(S.x - c[2], S.z - c[3])); }); } }
  C.ok(n.strike > 100 && n.save > 50 && lost.strike < n.strike * 0.03 && lost.save < n.save * 0.03, `on the tape: ${JSON.stringify(n)}, lost ${JSON.stringify(lost)}`); C.ok(cut < 0.3, `the ball's up to ${cut.toFixed(2)} m from where it was`); C.ok(late < 0.03 && off < 0.5, `out by ${late.toFixed(3)} s and ${off.toFixed(2)} m`); console.log(`  kicks and saves on the tape: ${JSON.stringify(n)}, lost ${JSON.stringify(lost)}, ${late.toFixed(3)} s and ${off.toFixed(2)} m out; the ball ${cut.toFixed(2)} m`);
}
export default async function () {
  const C = checker('fivesreplay'); await tape(C); const host = await startRoomHost(), b = await launch(); let H, G;
  try {
    [H, G] = await Promise.all([newPage(b, { width: 390, height: 844, mobile: true }), newPage(b, { width: 390, height: 844, mobile: true })]);
    await Promise.all([openMenu(H, host.url), openMenu(G, host.url)]); const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(500);
    await pickGame(H, 'cage', 'fives'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G); await till(H, () => RS.director.fives && RS.director.fives.state === 'pick', null, 30000); await till(G, () => RS.director.fives && RS.director.fives.state === 'wait', null, 30000); await ev(H, () => RS.director.fives.act('kick'));
    const on = await Promise.all([H, G].map(p => till(p, () => { const f = RS.director.fives; return f.state === 'match' && f.match.phase === 'play'; }, null, 45000))); C.ok(on[0] && on[1], 'they aren\'t both playing'); if (!on[0] || !on[1]) return C.fails;
    // a goal: hit from ten metres, so there's something on the tape
    const goal = async () => { await till(H, () => RS.director.fives.match.phase === 'play'); await sleep(900); await ev(H, () => { const m = RS.director.fives.match, k = m.ball; m.phase = 'play'; m.calm = 0; k.owner = -1; k.x = 0; k.y = 0.5; k.z = -9; k.vx = 0; k.vy = 1; k.vz = -26; m.last = 2; m.shot = null; const gk = m.men.find(q => q.side === 1 && q.keeper); gk.x = 6; gk.z = -5; for (const q of m.men) if (q !== gk && Math.abs(q.x) < 2 && q.z < -8) q.x += q.x < 0 ? -3 : 3; }); return till(H, () => RS.director.fives.match.phase === 'goal', null, 5000); };
    const both = () => Promise.all([H, G].map(p => till(p, () => { const f = RS.director.fives; return !!f.replay && f.view.replaying; }, null, 9000)));
    // 1: left alone, it's on both at once, the match under it's one match, and then they kick off
    C.ok(await goal(), 'no goal'); await ev(G, () => { const f = RS.director.fives; for (const q of [null, { g: 'x', s: 1 }, { g: 9, s: 1, f: 'nobody' }]) f.hearReplay(q); window.__early = !!f.replay; }); let r = await both(); C.ok(r[0] && r[1] && !(await ev(G, () => __early)), `the replay's on: host ${r[0]}, joiner ${r[1]}, before it was asked for: ${await ev(G, () => __early)}`);
    await sleep(1200); let [h, g] = await Promise.all([see(H), see(G)]); if (SHOTS) for (const [n, p] of [['host', H], ['guest', G]]) await p.screenshot({ path: `${SHOTS}/replay_${n}.png` });
    C.ok(h.ph === 'goal' && g.ph === 'goal' && h.score === g.score && h.hint === 'TAP TO SKIP' && g.hint === 'TAP TO SKIP' && Math.abs(h.pt - g.pt) < 1, `under it: ${JSON.stringify([h, g].map(x => ({ ...x, men: 0 })))}`);
    C.ok((await Promise.all([H, G].map(p => till(p, () => { const f = RS.director.fives; return !f.replay && !f.view.replaying && !f.show && f.match.phase !== 'goal'; }, null, 25000)))).every(Boolean), 'it never ended by itself');
    await Promise.all([H, G].map(p => till(p, () => RS.director.fives.match.phase === 'play'))); await sleep(700); [h, g] = await Promise.all([see(H), see(G)]); const off = h.men.map((q, i) => Math.hypot(q[0] - g.men[i][0], q[1] - g.men[i][1])).sort((x, y) => x - y); C.ok(h.score === g.score && Math.abs(h.clock - g.clock) < 1.2 && off[5] < 1.5, `after it: ${h.score} at ${h.clock} / ${g.score} at ${g.clock}, half of them within ${off[5].toFixed(2)} m`);
    C.ok(await ev(H, () => RS.director.fives.match.o.goalT) === 7, 'the next goal\'s pause is still the long one');
    // 2: the joiner's had enough: only theirs ends. Then the host has
    C.ok(await goal(), 'no second goal'); r = await both(); C.ok(r[0] && r[1], `the second replay: ${r}`); await sleep(500); await G.touchscreen.tap(195, 330); await sleep(500); [h, g] = await Promise.all([see(H), see(G)]);
    C.ok(!g.re && !g.v && g.ph === 'goal' && /1 OF 2/.test(g.hint) && h.v && h.ph === 'goal' && h.show.join() === '1,2,false', `the joiner's skipped: ${JSON.stringify([h, g].map(x => ({ ...x, men: 0 })))}`); if (SHOTS) await G.screenshot({ path: `${SHOTS}/replay_wait.png` });
    await H.touchscreen.tap(195, 330); C.ok((await Promise.all([H, G].map(p => till(p, () => { const f = RS.director.fives; return f.match.phase !== 'goal' && !f.replay && !f.view.replaying; }, null, 1800)))).every(Boolean), `both have skipped and it isn't the kick-off: ${JSON.stringify([await see(H), await see(G)].map(x => ({ ...x, men: 0 })))}`);
    // 3: the host goes in the middle of one
    C.ok(await goal(), 'no third goal'); r = await both(); C.ok(r[0] && r[1], `the third replay: ${r}`); const was = (await see(G)).score; await H.close(); H = null; C.ok(await till(G, () => { const f = RS.director.fives; return f.host && f.match.phase === 'play' && !f.replay && !f.view.replaying && !f.show; }, null, 25000), `the host went in the middle: ${JSON.stringify({ ...(await see(G)), men: 0 })}`); g = await see(G); C.ok(g.score === was, `the score was ${was}, and is ${g.score}`);
    C.ok(!G.errors.length, 'page errors: ' + G.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); await (host.stop ? host.stop() : host.close && host.close()); }
  return C.fails;
}
