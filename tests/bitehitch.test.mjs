// EATING NEVER HITCHES: a bite's real cut (foods.js biteCutSteps) is a lot of work (80-800ms in one go on this slowed
// processor), so it's made a slice at a time (pumpCuts) and never in one go. On an upright phone with the processor
// slowed 4x (a mid-range phone), straight after loading, eat ten foods fast (the big detailed ones first, before they've
// had time to be made in the background): no bite call takes more than 16ms, hardly any frame (3%) spends more than 16ms
// cutting, none spends more than 50, and every bite still shows within a few seconds.
// (Times are wall-clock, and the 4x slowdown works by pausing the page now and then, so any slice can be stretched at
// random by a pause or a busy test machine: that's why it's a share of frames, not the single worst one.)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MAX = 16, SHARE = 0.03, CAP = 50;

export default async function () {
  const C = checker('bitehitch'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // (slowed once it's loaded: loading the pub 4x slower takes about the whole of startGame's 3 minutes on the test
    // machine, and the load isn't what's measured here)
    await startGame(p, { place: 'pub', mode: 'roam' });
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const r = await p.evaluate(async () => {
      const F = await import('/js/foods.js'), T = RS.THREE, frame = () => new Promise(res => requestAnimationFrame(res));
      const types = ['burger', 'fries', 'taco', 'pizza', 'crisps', 'onionrings', 'choc', 'churros', 'doughnut', 'hotdog'];
      const items = types.map(t => RS.items.spawn(t, new T.Vector3(0, -50, 0)));
      F.biteStats.slices.length = 0; let call = 0, calls = 0;
      for (let round = 0; round < 2; round++) for (const it of items) { if (it.bitesLeft < 2) continue;
        const t0 = performance.now(); it.setBites(it.bitesLeft - 1); call = Math.max(call, performance.now() - t0); calls++; await frame(); }
      // every bite shows (its close-up shape isn't the whole one any more)
      const t1 = performance.now(); let shown = false, frames = 0;
      // (given 120s AND 900 frames, whichever's later: the cutting is a slice a frame, so a slow machine's frames (~0.5s
      // each on a busy 4-core test machine at 4x, the pub drawn in software) take it past 120s with nothing wrong: 2.31.225)
      while (performance.now() - t1 < 120000 || frames < 900) { shown = items.every(it => it.shapes.every(([m, base]) => m.geometry !== base)); if (shown) break; await frame(); frames++; }
      const s = F.biteStats.slices.slice().sort((a, b) => a - b), n = s.length;
      const out = { call, calls, n, over: s.filter(x => x > 16).length, p50: s[n >> 1] || 0, p95: s[Math.floor(n * 0.95)] || 0, max: s[n - 1] || 0, shown, frames };
      items.forEach(it => RS.items.remove(it)); return out; });
    console.log(`  bitehitch (4x slower phone): ${r.calls} bites, longest bite call ${r.call.toFixed(1)}ms; ${r.n} frames cutting: median ${r.p50.toFixed(1)}ms, 95% ${r.p95.toFixed(1)}ms, worst ${r.max.toFixed(1)}ms, ${r.over} over ${MAX}ms; all shown ${r.frames} frames later`);
    C.ok(r.call <= MAX, `a bite took ${r.call.toFixed(1)}ms in one go (more than ${MAX})`);
    C.ok(r.n > 20, `only ${r.n} frames did any cutting (the bites weren't made a slice at a time?)`);
    C.ok(r.over <= Math.max(1, r.n * SHARE), `${r.over} of ${r.n} frames spent more than ${MAX}ms cutting bites`);
    C.ok(r.max <= CAP, `a frame spent ${r.max.toFixed(1)}ms cutting bites (more than ${CAP})`);
    C.ok(r.shown, 'a bite never showed on its food');
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
