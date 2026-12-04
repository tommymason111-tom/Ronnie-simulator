// EATING NEVER HITCHES: a bite's real cut (foods.js biteCutSteps) is a lot of work, so it's made a slice at a time
// (pumpCuts) and never in one go. On an upright phone with the processor slowed 4x (a mid-range phone), straight
// after loading, eat ten foods fast (the big detailed ones first, before they've had time to be made in the background):
// no bite call and no frame's slice of cutting takes more than 16ms, and every bite still shows within a few seconds.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX = 16;

export default async function () {
  const C = checker('bitehitch'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async () => {
      const F = await import('/js/foods.js'), T = RS.THREE, frame = () => new Promise(res => requestAnimationFrame(res));
      const types = ['burger', 'fries', 'taco', 'pizza', 'crisps', 'onionrings', 'choc', 'churros', 'doughnut', 'hotdog'];
      const items = types.map(t => RS.items.spawn(t, new T.Vector3(0, -50, 0)));
      F.biteStats.slice = 0; let call = 0, calls = 0;
      for (let round = 0; round < 2; round++) for (const it of items) { if (it.bitesLeft < 2) continue;
        const t0 = performance.now(); it.setBites(it.bitesLeft - 1); call = Math.max(call, performance.now() - t0); calls++; await frame(); }
      // every bite shows (its close-up shape isn't the whole one any more)
      const t1 = performance.now(); let shown = false, frames = 0;
      while (performance.now() - t1 < 120000) { shown = items.every(it => it.shapes.every(([m, base]) => m.geometry !== base)); if (shown) break; await frame(); frames++; }
      const out = { call, calls, slice: F.biteStats.slice, shown, frames }; items.forEach(it => RS.items.remove(it)); return out; });
    console.log(`  bitehitch (4x slower phone): ${r.calls} bites, longest bite call ${r.call.toFixed(1)}ms, longest cutting slice in a frame ${r.slice.toFixed(1)}ms, all shown ${r.frames} frames later`);
    C.ok(r.call <= MAX, `a bite took ${r.call.toFixed(1)}ms in one go (more than ${MAX})`);
    C.ok(r.slice <= MAX, `a frame spent ${r.slice.toFixed(1)}ms cutting bites (more than ${MAX})`);
    C.ok(r.shown, 'a bite never showed on its food');
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
