// 5-A-SIDE: A GOAL ON YOUR OWN, FROM THE NET TO THE KICK-OFF (js/fives/index.js startReplay ... endReplay): they celebrate, whoever scored gets their own one
// seen, then the replay, then straight to the kick-off with everybody walked home; and one tap, whenever it comes, gets on with it. 390x844
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('fivesgoal'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'cage', mode: 'fives' }); const till = (f, a, t = 20000) => p.waitForFunction(f, a, { timeout: t, polling: 20 }).then(() => true, () => false);
    await till(() => RS.director.fives && RS.director.fives.state === 'pick', null, 40000); await p.evaluate(() => RS.director.fives.act('kick')); C.ok(await till(() => { const f = RS.director.fives; return f.state === 'match' && f.match.phase === 'play'; }, null, 40000), 'it never kicked off'); if (C.fails.length) return C.fails;
    // (time as the match has it: what's on the screen each frame, from the goal on. The frames are ours: a slow machine makes no odds)
    const goal = (tap) => p.evaluate((tap) => { const f = RS.director.fives, D = RS.director, m = f.match, k = m.ball; RS.renderer.setAnimationLoop(null); const go = () => D.update(1 / 30); let n = 0; while (m.phase !== 'play' && n++ < 900) go(); for (let i = 0; i < 40; i++) go(); m.phase = 'play'; m.calm = 0; k.owner = -1; k.x = 0; k.y = 0.5; k.z = -9; k.vx = 0; k.vy = 1; k.vz = -26; m.last = 2; m.shot = null; m.men[5].x = 6; m.men[5].z = -5; n = 0; while (m.phase !== 'goal' && n++ < 200) go();
      const o = { goal: m.phase === 'goal', on: -1, off: -1, set: -1, play: -1, own: 0, taps: 0 }; for (let i = 1; i < 900 && o.play < 0; i++) { const t = i / 30; if (tap && !o.taps && (tap === 'before' ? t > 1.5 : f.view.replaying && t - o.on > 1)) { o.taps++; o.at = t; f.skip(); } go(); if (f.view.replaying && o.on < 0) o.on = t; if (!f.view.replaying && o.on >= 0 && o.off < 0) o.off = t; if (!f.view.replaying && m.phase === 'goal' && m.pt > 2.4) o.own += 1 / 30; if (m.phase === 'set' && o.set < 0) { o.set = t; } if (m.phase === 'play') { o.play = t; o.far = m.men.filter(q => !q.out && q.slot !== m.scorer).map(q => Math.hypot(q.x - q.tx, q.z - q.tz)).sort((a, b) => b - a)[1]; } } for (const q in o) if (typeof o[q] === 'number') o[q] = +o[q].toFixed(2); return o; }, tap);
    const a = await goal(''); C.ok(a.goal && a.own > 1.5 && a.on > 3.5 && a.on < 5 && a.off > a.on + 2, `left alone: ${JSON.stringify(a)}: the scorer's own one isn't seen before the replay`); C.ok(a.set - a.off < 0.2 && a.play - a.off < 2.2 && a.far < 3, `left alone: ${JSON.stringify(a)}: it isn't straight to the kick-off after it`);
    const c = await goal('before'); C.ok(c.goal && c.taps === 1 && c.on < 0 && c.set - c.at < 0.2, `a tap before the replay: ${JSON.stringify(c)}`); const d = await goal('in'); C.ok(d.goal && d.taps === 1 && d.on > 0 && d.set - d.at < 0.2, `one tap in the replay: ${JSON.stringify(d)}`); console.log('  ' + JSON.stringify([a, c, d]));
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
