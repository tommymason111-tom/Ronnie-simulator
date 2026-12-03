// HOOVER EATS (the hoover power-up sucks a food in whole) use the phone's big bite crumbs and the KCAL sticker, like a bite
// (juice.bite), not just the little crumbs. A phone held upright, the pub.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('hoovercrumbs'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30);
      const was = RS.juice.bigCount || 0, it = RS.items.spawn('burger', RS.player.mouth.clone().addScaledVector(RS.player.fwd, 0.5)); if (!it) return { err: 'no food' };
      RS.powerups.eatWhole(it, 'hoover'); RS.sim(0.2, 1 / 30); return { gain: (RS.juice.bigCount || 0) - was, dead: !!it.dead }; });
    console.log('  hoover bite:', JSON.stringify(r));
    C.ok(!r.err, r.err); if (!r.err) C.ok(r.gain >= 20, `a hoover eat threw no big crumbs (${r.gain})`);
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
