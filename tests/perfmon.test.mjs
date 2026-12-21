// THE PERF DASHBOARD AND THE DIAGNOSTICS RECORDER (js/perfmon.js), on an upright phone:
//   - a normal game never fetches the file and has nothing of it on the page (zero cost when off)
//   - ?diag=1 switches the recorder on: the readout sits along the bottom edge, clear of the middle of the screen and of
//     every other HUD box; the report has the numbers (fps, 1% low, draw calls, triangles, memory, the load timeline)
//   - a page that dies without closing leaves its last operations behind: the next load files it as KILLED
//   - Settings has the switch and the report; developer mode's dashboard comes on with rs_perfdash; EXPORT gives JSON
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8');
const PHONE = { width: 390, height: 844, mobile: true };

export default async function () {
  const C = checker('perfmon'), b = await launch();
  try {
    // ---- off: nothing of it
    { const p = await newPage(b, PHONE); const asked = []; p.on('request', r => { if (/perfmon\.js/.test(r.url())) asked.push(r.url()); });
      await startGame(p, { place: 'pub', mode: 'roam' }); await sleep(1500);
      const r = await p.evaluate(() => ({ pm: !!window.__perfmon, dash: !!document.getElementById('pm-dash'), marks: performance.getEntriesByType('mark').filter(m => m.name.startsWith('rs:')).map(m => m.name.slice(3)) }));
      C.ok(!asked.length && !r.pm && !r.dash, `a normal game loaded the perf monitor (${asked.length} requests, ${JSON.stringify(r)})`);
      for (const k of ['game', 'models', 'build', 'built', 'frame1', 'shown']) C.ok(r.marks.includes(k), `the load timeline has no '${k}' mark (${r.marks.join(',')})`);
      C.ok(!p.errors.length, 'page errors (off): ' + p.errors.slice(0, 2).join(' | '));
      await p.context().close(); }
    // ---- diagnostics on, from the address
    { const p = await newPage(b, PHONE);
      // (a page that's killed says nothing as it goes: once __die is set, no pagehide or visibilitychange reaches the game)
      await p.addInitScript(() => { for (const t of [window, document]) for (const k of ['pagehide', 'visibilitychange']) t.addEventListener(k, (e) => { if (window.__die) e.stopImmediatePropagation(); }, true); });
      await startGame(p, { place: 'pub', mode: 'roam', extra: '&diag=1' });
      await p.waitForFunction(() => window.__perfmon && window.__perfmon.on && document.getElementById('pm-dash'), null, { timeout: 30000 }).catch(() => {});
      await sleep(6500);
      await p.evaluate(CHECK);
      const r = await p.evaluate(() => { const el = document.getElementById('pm-dash'), q = el && el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
        const o = window.__perfmon ? window.__perfmon.report() : null;
        return { rect: q && [q.left, q.top, q.right, q.bottom], W, H, text: el && el.textContent, cut: el && el.scrollWidth > el.clientWidth + 1,
          ov: window.__hudOverlap({}).filter(x => /pm-dash/.test(x.a + x.b)), mid: window.__hudMiddle({}).filter(x => /pm-dash/.test(JSON.stringify(x))),
          netStats: getComputedStyle(document.getElementById('net-stats')).display, o, txt: window.__perfmon ? window.__perfmon.text() : '', run: localStorage.getItem('rs_diag_run') }; });
      C.ok(r.rect, 'no readout with ?diag=1');
      if (r.rect) { const [x0, y0, x1, y1] = r.rect;
        C.ok(x0 >= 0 && x1 <= r.W && y1 <= r.H + 0.5 && y0 > r.H * 0.7, `the readout isn't along the bottom edge: ${r.rect.map(Math.round)} of ${r.W}x${r.H}`);
        C.ok(!r.cut, `the readout's text is cut off: "${r.text}"`);
        C.ok(!r.ov.length, 'the readout overlaps the HUD: ' + JSON.stringify(r.ov).slice(0, 300));
        C.ok(!r.mid.length, 'the readout is in the middle of the screen'); }
      C.ok(r.netStats === 'none', 'the FPS / PING readout is still up under it');
      const o = r.o || {};
      C.ok(o.now && o.now.fps > 0 && o.now.calls > 0 && o.now.tris > 0 && o.now.tex > 0 && o.now.geo > 0, 'the report has no live numbers: ' + JSON.stringify(o.now));
      C.ok(o.recent && o.recent.fps > 0 && o.recent.low > 0 && o.recent.low <= o.recent.fps + 0.2, 'no fps / 1% low: ' + JSON.stringify(o.recent));
      C.ok(o.load && o.load.last && o.load.last.built > 0 && o.load.last.shown >= o.load.last.frame1, 'no load timeline: ' + JSON.stringify(o.load && o.load.last));
      C.ok(o.downloads && o.downloads.n > 50 && o.downloads.slow.length, 'no downloads list');
      C.ok(o.ops && o.ops.some(x => x.k === 'step' && /^playing/.test(x.d)), 'the operations log has no playing step: ' + JSON.stringify(o.ops).slice(0, 300));
      C.ok(/fps now/.test(r.txt) && /LAST OPERATIONS/.test(r.txt) && r.txt.length < 6000, 'the words report is wrong: ' + r.txt.slice(0, 200));
      C.ok(r.run && JSON.parse(r.run).step && JSON.parse(r.run).ops.length, 'nothing written for a killed page to leave behind');
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/perfmon-dash.png' });
      // the report page: opens on a tap, closes, takes the taps
      await p.evaluate(() => document.getElementById('pm-dash').click()); await sleep(400);
      const pn = await p.evaluate(() => { const e = document.getElementById('pm-panel'), bs = [...e.querySelectorAll('.pm-bar button')].map(x => { const q = x.getBoundingClientRect(); return [x.textContent, q.left >= 0 && q.right <= innerWidth && q.height >= 40]; });
        return { on: e.classList.contains('on'), bs, body: e.querySelector('.pm-body').textContent.length, wide: e.querySelector('.pm-body').scrollWidth > innerWidth + 2 }; });
      C.ok(pn.on && pn.bs.length === 5 && pn.bs.every(x => x[1]) && pn.body > 300 && !pn.wide, 'the report page is wrong: ' + JSON.stringify(pn));
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/perfmon-report.png' });
      await p.evaluate(() => document.querySelector('#pm-panel [data-a="close"]').click());
      // ---- the page dies (no pagehide): the next load files it as killed, with its last operations
      await p.evaluate(() => { window.__perfmon.state.saveAt = 0; window.__die = true; }); await sleep(1300);
      await p.goto('http://game.local/index.html', { timeout: 120000 });
      await p.waitForFunction(() => window.__perfmon && document.querySelector('.playbtn'), null, { timeout: 60000 }).catch(() => {});
      const k = await p.evaluate(() => { const h = JSON.parse(localStorage.getItem('rs_diag_hist') || '[]'); return { n: h.length, ended: h[0] && h[0].ended, step: h[0] && h[0].step, ops: h[0] && h[0].ops.length, txt: window.__perfmon ? window.__perfmon.text() : '', on: window.__perfmon && window.__perfmon.on }; });
      C.ok(k.n === 1 && /KILLED/.test(k.ended) && /^playing/.test(k.step) && k.ops > 2, 'a page that died left nothing behind: ' + JSON.stringify({ ...k, txt: 0 }));
      C.ok(/EARLIER SESSION/.test(k.txt) && /KILLED/.test(k.txt), 'the report says nothing of the killed session');
      C.ok(k.on, 'the recorder is not running on the title with diagnostics on');
      // ---- Settings: the switch says ON, the report opens from it, switching it off stops the recorder
      await p.evaluate(() => document.querySelector('#cog').click()); await sleep(500);
      const st = await p.evaluate(async () => { const sw = document.getElementById('set-diag'), ob = document.getElementById('set-diag-open'); if (!sw || !ob) return { none: true };
        const o = { on: sw.getAttribute('aria-checked'), vis: sw.getClientRects().length > 0 }; ob.click(); await new Promise(r => setTimeout(r, 500));
        o.panel = !!(document.getElementById('pm-panel') && document.getElementById('pm-panel').classList.contains('on')); window.__perfmon.close();
        sw.click(); await new Promise(r => setTimeout(r, 500)); o.off = sw.getAttribute('aria-checked'); o.ls = localStorage.getItem('rs_diag'); o.running = window.__perfmon.on; return o; });
      C.ok(!st.none && st.on === 'true' && st.panel && st.off === 'false' && st.ls === '0' && !st.running, 'Settings: the diagnostics switch or report is wrong: ' + JSON.stringify(st));
      C.ok(!p.errors.length, 'page errors (diag): ' + p.errors.slice(0, 2).join(' | '));
      await p.context().close(); }
    // ---- developer mode's dashboard
    { const p = await newPage(b, PHONE);
      await p.addInitScript(() => { try { localStorage.setItem('rs_perfdash', '1'); } catch (e) {} });
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      await p.waitForFunction(() => window.__perfmon && window.__perfmon.on, null, { timeout: 30000 }).catch(() => {}); await sleep(2500);
      const r = await p.evaluate(() => ({ on: !!(window.__perfmon && window.__perfmon.on), dash: !!document.getElementById('pm-dash'), run: localStorage.getItem('rs_diag_run'), json: window.__perfmon ? JSON.stringify(window.__perfmon.report()).length : 0 }));
      C.ok(r.on && r.dash && r.json > 500, 'developer mode: no dashboard with rs_perfdash: ' + JSON.stringify(r));
      C.ok(!r.run, 'the dashboard alone wrote a diagnostics record (only DIAGNOSTICS should)');
      const tab = await p.evaluate(async () => { const t = document.querySelector('.dv-tabs [data-tab="perf"]'); if (!t) return { none: true }; t.click(); await new Promise(r => setTimeout(r, 200));
        const bt = document.querySelector('[data-pdash]'); const was = bt && bt.classList.contains('on'); bt && bt.click(); await new Promise(r => setTimeout(r, 600));
        return { was, on: window.__perfmon.on, dash: !!document.getElementById('pm-dash'), netStatsRule: document.body.classList.contains('pm-on') }; });
      C.ok(!tab.none && tab.was && !tab.on && !tab.dash && !tab.netStatsRule, "the dev panel's PERF tab didn't switch the dashboard off: " + JSON.stringify(tab));
      C.ok(!p.errors.length, 'page errors (dev): ' + p.errors.slice(0, 2).join(' | '));
      await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
