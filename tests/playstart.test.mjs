// THE TAP ON PLAY NEVER FREEZES THE GAME (the owner: "when you get into the game and click on play it freezes for almost 10
// seconds sometimes, but it should be instant"). On an upright phone with the processor slowed 4x (a mid-range phone) and
// no requestIdleCallback (an iPhone hasn't got it: that's where the freeze was, the background work piling up): the level
// loads, PLAY is tapped with a finger, and for 30 seconds after it nothing holds the page up for long.
//   ANSWER  ms from the finger lifting to the next frame being done
//   STALL   no single stall longer than this;  OVER of them over 100 ms at most;  TOTAL all of those over 50 ms added up
// Times are the page's own work: draw calls are left out (lib/stalls.js). The limits are looser than what's aimed for
// (100 ms, none over 100, 1 s in all), because the 4x slowdown works by pausing the page and a busy test machine does too.
// CASES=pub:everyone,garden:bbq
import fs from 'fs';
import { launch, newPage, checker, sleep } from './lib/game.mjs';
const CASES = (process.env.CASES || 'pub:everyone,garden:bbq').split(','), SECS = 30, ANSWER = 250, STALL = 250, OVER = 5, TOTAL = 2500;

export default async function () {
  const C = checker('playstart'), b = await launch();
  for (const c of CASES) { const [place, mode] = c.split(':'); let p;
    try {
      p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript({ content: fs.readFileSync(new URL('./lib/stalls.js', import.meta.url), 'utf8') });
      await p.goto(`http://game.local/index.html?go=1&place=${place}&mode=${mode}`, { timeout: 180000 });
      await p.waitForFunction(() => { const b = document.getElementById('play-flat'); return window.RS && b && !b.disabled && b.offsetParent && !document.querySelector('#loadscreen.on'); }, null, { timeout: 180000, polling: 100 });
      const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(1000);
      const [x, y] = await p.evaluate(() => { const r = document.getElementById('play-flat').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const n = await p.evaluate(() => __st.taps.length); await p.touchscreen.tap(x, y); await sleep((SECS + 1) * 1000);
      const r = await p.evaluate(([n, S]) => { const t = __st.taps[n]; if (!t) return null; return { ans: Math.round(t[2] - t[0]), L: __st.between(t[0], t[0] + S * 1000).map(l => [l[1], ((l[0] - t[0]) / 1000).toFixed(1)]), mode: RS.director.mode, on: RS.player.enabled !== false }; }, [n, SECS]);
      C.ok(r, `${c}: the tap on PLAY was never heard`); if (!r) continue;
      const sum = r.L.reduce((a, l) => a + l[0], 0), big = r.L.filter(l => l[0] > 100);
      console.log(`  playstart ${c} (4x slower phone): PLAY answered in ${r.ans}ms; the ${SECS}s after: ${r.L.length} stalls over 50ms, ${sum}ms in all, ${big.length} over 100ms: ${r.L.slice(0, 6).map(l => `${l[0]}ms at ${l[1]}s`).join(', ')}`);
      C.ok(r.mode === mode, `${c}: playing ${r.mode} instead`); C.ok(r.ans <= ANSWER, `${c}: PLAY took ${r.ans}ms to do anything (more than ${ANSWER})`);
      C.ok(!r.L.length || r.L[0][0] <= STALL, `${c}: the game froze for ${r.L[0] && r.L[0][0]}ms, ${r.L[0] && r.L[0][1]}s after PLAY (more than ${STALL})`);
      C.ok(big.length <= OVER, `${c}: ${big.length} freezes over 100ms in the ${SECS}s after PLAY (more than ${OVER})`); C.ok(sum <= TOTAL, `${c}: frozen for ${sum}ms in all in the ${SECS}s after PLAY (more than ${TOTAL})`);
      C.ok(!p.errors.length, `${c}: page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
    } catch (e) { C.ok(false, `${c}: ` + e.message.slice(0, 300)); }
    if (p) await p.context().close().catch(() => {}); }
  await b.close(); return C.fails;
}
