// SEARCH & DESTROY DOESN'T LAG (the owner, 2026-12-04: "Search and destroy currently lags quite a bit"): a live round at
// Lidl on an upright phone, solo with a full set of bots, the processor slowed 4x, you firing the whole time:
//   - no rule in the page's CSS hangs off a :has() on the body (or html): with one, every class or text change anywhere
//     (S&D's HUD changes some every frame) made the browser work out the styles of the whole page again, three or four
//     times a frame (the shop / scoreboard / splash rules were body:has(#sd-pick.on); now body classes, sndui.js)
//   - the page's styles are worked out again for few elements a frame (it was ~425 elements and ~20ms a frame here, 3.5 restyles), and never for most of it at once
//   - the frame's own work (the game's update and the draw's JavaScript) is in budget: median and 90th percentile
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';

const FRAMES = 60;
export default async function () {
  const C = checker('perfsnd'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'shop', mode: 'snd' });
    // (every :has() whose subject is the body, html or :root: any change on the page re-styles all of it)
    const has = await p.evaluate(() => { const bad = []; const walk = (rules) => { for (const r of rules) { if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; } const sel = r.selectorText || '';
        for (const part of sel.split(',')) if (/(^|[\s>+~(])(html|body|:root)[^\s>+~,]*:has\(/.test(part.trim()) || /^:has\(/.test(part.trim())) bad.push(part.trim().slice(0, 80)); } };
      for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) {} } return bad; });
    C.ok(!has.length, `a :has() on the whole page (every change anywhere re-styles all of it, every frame in S&D): ${has.slice(0, 4).join(' | ')}`);
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 150 && s.phase !== 'buy'; i++) RS.sim(1 / 30);
      s.closePicker(); s.H.ends = s.clock; for (let i = 0; i < 30; i++) RS.sim(1 / 30);
      window.__draw = () => RS.renderer.render(RS.scene, (s.viewCam && s.viewCam()) || RS.player.camera);
      for (let i = 0; i < 20; i++) { const me = s.mine(); if (me) me.hp = 1e6; RS.sim(1 / 30); window.__draw(); } });
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const play = (N) => { const s = RS.director.snd, fr = [];
      for (let i = 0; i < N; i++) { const me = s.mine(); if (me) me.hp = 1e6;
        if (i % 3 === 0) { s.my.firing = true; s.my.nextShot = 0; try { s.fire(); } catch (e) {} }
        const t0 = performance.now(); RS.sim(1 / 30); window.__draw(); fr.push(performance.now() - t0); }
      const z = [...fr].sort((a, b) => a - b); return { phase: s.phase, bots: [...s.F.values()].filter(f => f.bot && f.alive).length, p50: Math.round(z[N >> 1]), p90: Math.round(z[Math.floor(N * 0.9)]) }; };
    // (with the browser's trace on to count the restyles, then timed again without it: the trace slows it down)
    const tev = []; cdp.on('Tracing.dataCollected', d => tev.push(...d.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' });
    await p.evaluate(play, FRAMES);
    const done = new Promise(res => cdp.once('Tracing.tracingComplete', res)); await cdp.send('Tracing.end'); await done;
    const r = await p.evaluate(play, FRAMES);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await sleep(0);
    let n = 0, els = 0, big = 0, ms = 0; for (const e of tev) if (e.ph === 'X' && e.name === 'UpdateLayoutTree') { const c = (e.args && (e.args.elementCount ?? (e.args.data && e.args.data.elementCount))) || 0; n++; els += c; ms += (e.dur || 0) / 1000; if (c > 150) big++; }
    const per = { recalcs: +(n / FRAMES).toFixed(1), elements: Math.round(els / FRAMES), ms: +(ms / FRAMES).toFixed(1), whole: big };
    console.log('  perfsnd:', JSON.stringify({ ...r, styles: per }));
    C.ok(r.phase === 'live' && r.bots >= 5, `the round wasn't live with its bots: ${JSON.stringify(r)}`);
    C.ok(per.elements < 120, `the page's styles were worked out again for ${per.elements} elements a frame (was ~425 with the body :has() rules; ~10 now): ${JSON.stringify(per)}`);
    C.ok(per.whole <= 2, `${per.whole} times in ${FRAMES} frames the styles of most of the page were worked out again at once: ${JSON.stringify(per)}`);
    // (the budget's for the test machine slowed 4x. Before the fix: ~80-100ms median, ~150-230 at the 90th; after: ~50 / ~70-90.
    // The restyle counts above are the exact check: these times wander with how busy the machine is)
    C.ok(r.p50 < 75 && r.p90 < 150, `a frame (update + the draw's JavaScript, the processor slowed 4x) took ${r.p50}ms (median), ${r.p90}ms (90th percentile)`);
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
