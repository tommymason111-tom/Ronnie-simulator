// KICK ABOUT: YOUR KICK-OFF, on an upright phone in a real match (js/fives/sim.js KICKOFF; the sums are fivesim's FV=kick). Left alone with the ball for 15 s it's still yours, nobody of theirs has come into the circle, and the clock on the
// screen's waited; then a thumb on PASS, and it's a mate's, and the clock's going. SHOTS=dir keeps a picture of it while it waits
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const SHOTS = process.env.SHOTS || '';
export default async function () {
  const C = checker('fiveskick'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'cage', mode: 'fives' }); const till = (f, a, t = 20000) => p.waitForFunction(f, a, { timeout: t, polling: 20 }).then(() => true, () => false);
    await till(() => RS.director.fives && RS.director.fives.state === 'pick', null, 40000); await p.evaluate(() => RS.director.fives.act('kick')); C.ok(await till(() => { const f = RS.director.fives; return f.state === 'match' && f.match.phase === 'play'; }, null, 40000), 'it never kicked off'); if (C.fails.length) return C.fails;
    // (a goal against us a few seconds in, so it's ours to take and the clock's been going. The frames are the test's: a slow machine makes no odds)
    const a = await p.evaluate(() => { const f = RS.director.fives, D = RS.director, m = f.match, E = f.hud.el.querySelector('time b'), go = () => D.update(1 / 30); RS.renderer.setAnimationLoop(null); window.__clk = () => E.textContent; m.calm = m.shy = 0; for (let i = 0; i < 90; i++) go(); const was = m.clock;
      m.phase = 'play'; m.shot = m.go = null; m.ball.owner = -1; m.last = m.men.length / 2 + 2; m.goal(m.way(1 - f.side)); f.skip(); for (let i = 0; i < 900 && !(m.phase === 'play' && m.ko); i++) { f.skip(); go(); } const o = { was: +was.toFixed(2), ours: m.set.side === f.side, me: f.me === m.set.tk && m.ball.owner === f.me, c0: m.clock, t0: __clk(), near: 99, mine: 0 }; let n = 0; for (; n < 450; n++) { go(); if (m.ball.owner === f.me && m.ko) o.mine++; for (const q of m.men) if (q.side !== f.side && !q.out) o.near = Math.min(o.near, Math.hypot(q.x, q.z)); } o.c1 = m.clock; o.t1 = __clk(); o.n = n; return o; });
    C.ok(a.ours && a.me && a.mine === a.n && a.near > 6 && a.c1 === a.c0 && a.t1 === a.t0 && /\d:\d\d/.test(a.t0), `stood over our kick-off for 15 s: ${JSON.stringify(a)}`);
    // (and everybody's there to be seen: a browser refuses to draw anybody whose picture of the sun's shadows has nothing in it, and only says so here. js/levels/cage.js nothingIn)
    { const g = await p.evaluate(() => { const G = RS.renderer.getContext(); for (let i = 0; i < 20 && G.getError(); i++); RS.renderer.render(RS.scene, RS.director.fives.cam); return G.getError(); }); C.ok(!g, `the browser wouldn't draw some of it (error ${g}): the players are invisible`); }
    // (and every one of them has their team's shirt on: one whose model's changed since tools/fives/lods.mjs was run gets none)
    { const bad = () => p.evaluate(() => { const f = RS.director.fives, no = []; f.match.men.forEach((m, i) => { const b = f.view.bodies[i]; let on = false; if (b) b.r.group.traverse(o => { if (o.isSkinnedMesh && o.visible && o.name === 'fives bib') on = true; }); if (!on) no.push(m.id || i); }); return no; }); const no = await bad(); C.ok(!no.length, `no team shirt on ${no.join(', ')}: run tools/fives/lods.mjs`); }
    if (SHOTS) { await p.evaluate(() => RS.renderer.render(RS.scene, RS.director.fives.cam)); await p.screenshot({ path: `${SHOTS}/fiveskick.png` }); }
    const k = await p.evaluate(() => { const r = document.querySelector('#fv .fv-b.pass').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(k[0], k[1]);
    const z = await p.evaluate(() => { const f = RS.director.fives, m = f.match, D = RS.director, o = { tk: m.set.tk, played: -1, got: -1 }; for (let i = 0; i < 90; i++) { D.update(1 / 30); if (o.played < 0 && !m.ko) o.played = i / 30; if (o.got < 0 && m.ball.owner >= 0 && m.ball.owner !== o.tk) o.got = m.ball.owner; } o.mate = o.got >= 0 && m.men[o.got].side === f.side; o.clock = m.clock; o.t = __clk(); return o; });
    C.ok(z.played >= 0 && z.played < 0.5 && z.mate && z.clock > a.c1 + 2 && z.t !== a.t1, `a tap of PASS: ${JSON.stringify(z)}`); console.log('  ' + JSON.stringify([a, z])); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
