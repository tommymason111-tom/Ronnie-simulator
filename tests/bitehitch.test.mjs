// EATING NEVER HITCHES: a bite's real cut (foods.js biteCutSteps) is a lot of work (80-800ms in one go on this slowed
// processor), so it's made a slice at a time (pumpCuts) and never in one go. On an upright phone with the processor
// slowed 4x (a mid-range phone), straight after loading, eat ten foods fast (the big detailed ones first, before they've
// had time to be made in the background): no bite call takes more than 16ms, hardly any frame (3%) spends more than 16ms
// cutting, none spends more than 50, and every bite still shows within a few seconds.
// The shapes are worked out in a worker where there is one (js/backroom.js), so hardly any frame here cuts anything: with
// the worker switched off (rs_backroom = 0) it's the slices again, and the same limits hold.
// And REAL MOUTHFULS (the part that was missing: this test passed while the owner's phone froze for a second, because it
// only ever called setBites, on ten foods, with requestIdleCallback there to spread the background work out, and only
// timed the cutting): a different page, as on an iPhone (no requestIdleCallback), food brought in and eaten the way the
// game does it, bite() and drink(), with its sound, crumbs, score and growing a size, from the first bite to the last and
// the next one brought in. Nothing the page does in all that time may stop it for longer than STALL.
// (Times are wall-clock, and the 4x slowdown works by pausing the page now and then, so any slice can be stretched at
// random by a pause or a busy test machine: that's why it's a share of frames, not the single worst one.)
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import fs from 'fs';

const MAX = 16, SHARE = 0.03, CAP = 50, STALL = +(process.env.STALL || 150), OVER = 2;
const FOODS = ['broccoli', 'burger', 'fries', 'taco', 'pizza', 'crisps', 'onionrings', 'choc', 'churros', 'doughnut', 'hotdog', 'pint', 'soft'], PART = process.env.BH || 'cut,slices,eat';

// eats one of each, the way the game does, and says what stopped the page for over 50ms meanwhile (lib/stalls.js)
async function mouthfuls(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  await p.addInitScript({ content: fs.readFileSync(new URL('./lib/stalls.js', import.meta.url), 'utf8') });
  await startGame(p, { place: 'pub', mode: 'roam' });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const r = await p.evaluate(async (want) => {
    const { FOODS } = await import('/js/config.js'), T = RS.THREE, wait = (ms) => new Promise(r => setTimeout(r, ms)), did = [], P = RS.player, types = want.filter(t => FOODS[t]); let bites = 0, bad = [];
    for (const t of types) { const at = (k) => did.push([performance.now(), t + ' ' + k]); at('brought in'); const it = RS.items.spawn(t, P.mouth.clone().addScaledVector(P.fwd, 0.1)); it.held = true; await wait(500); P.fx.noEat = 0;
      if (FOODS[t].drink) { at('drunk'); for (let i = 0; i < 60 && !it.empty; i++) { it.obj.position.copy(P.mouth); it.obj.quaternion.setFromEuler(new T.Euler(0, 0, 1.9)); it.obj.updateMatrixWorld(true); RS.drink(it, 0.1); await wait(16); } if (!it.empty) bad.push(t); bites++; await wait(700); try { RS.items.remove(it); } catch (e) {} continue; }
      const n = FOODS[t].bites; for (let k = 1; k <= n; k++) { const l = it.bitesLeft; at(k === n ? 'last bite' : 'bite ' + k); P.fx.noEat = 0; RS.bite(it); if (it.bitesLeft === l && !FOODS[t].veg) bad.push(t + ' ' + k); bites++; await wait(500); } }
    await wait(1500); const end = performance.now(), t0 = did[0][0];
    const L = __st.between(t0, end).map(l => { const d = did.filter(x => x[0] <= l[0] + l[1]).pop(); return [Math.round(l[1]), d ? d[1] : '?']; });
    return { bites, bad, types: types.length, L, secs: Math.round((end - t0) / 1000) }; }, FOODS);
  const big = r.L.filter(l => l[0] > STALL), sum = r.L.reduce((a, l) => a + l[0], 0);
  console.log(`  bitehitch, real mouthfuls (4x slower phone): ${r.bites} of ${r.types} foods and drinks in ${r.secs}s; ${r.L.length} stalls over 50ms (${sum}ms), ${big.length} over ${STALL}ms; the worst: ${r.L.slice(0, 8).map(l => l[0] + 'ms ' + l[1]).join(', ')}`);
  C.ok(!r.bad.length, `these weren't eaten: ${r.bad.slice(0, 6).join(', ')}`); C.ok(r.types >= 10, `only ${r.types} of the foods are in the game`);
  C.ok(big.length <= OVER && !big.some(l => l[0] > STALL * 2), `eating stopped the game ${big.length} times for over ${STALL}ms: ${big.slice(0, 6).map(l => l[0] + 'ms ' + l[1]).join(', ')}`);
  C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | ')); await p.context().close();
}

// setBites on ten foods; here: with no worker, the cutting done on the page a slice at a time
async function cuts(b, C, here) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  // (slowed once it's loaded: loading the pub 4x slower takes about the whole of startGame's 3 minutes on the test
  // machine, and the load isn't what's measured here)
  if (here) await p.addInitScript(() => { try { sessionStorage.setItem('rs_backroom', '0'); } catch (e) {} });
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
  console.log(`  bitehitch${here ? ' without the worker' : ''} (4x slower phone): ${r.calls} bites, longest bite call ${r.call.toFixed(1)}ms; ${r.n} frames cutting: median ${r.p50.toFixed(1)}ms, 95% ${r.p95.toFixed(1)}ms, worst ${r.max.toFixed(1)}ms, ${r.over} over ${MAX}ms; all shown ${r.frames} frames later`);
  C.ok(r.call <= MAX, `a bite took ${r.call.toFixed(1)}ms in one go (more than ${MAX})`);
  if (here) C.ok(r.n > 20, `only ${r.n} frames did any cutting (the bites weren't made a slice at a time?)`);
  C.ok(r.over <= Math.max(1, r.n * SHARE), `${r.over} of ${r.n} frames spent more than ${MAX}ms cutting bites`);
  C.ok(r.max <= CAP, `a frame spent ${r.max.toFixed(1)}ms cutting bites (more than ${CAP})`);
  C.ok(r.shown, 'a bite never showed on its food');
  C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | ')); await p.context().close();
}

export default async function () {
  const C = checker('bitehitch'), b = await launch();
  try {
    if (PART.includes('cut')) await cuts(b, C, false);
    if (PART.includes('slices')) await cuts(b, C, true);
    if (PART.includes('eat')) await mouthfuls(b, C);
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
