// THE LOBBY GONE BEFORE A PLACE IS BUILT (js/quality.js forgetBody): everybody stood in the lobby has a body, and the list of bodies the quality
// settings keep was only tidied by a game that's running. So from LET'S EAT to the end of the first place's build, when an iPhone has least to
// spare, the lobby's whole stage was still held. Upright phone, the title to the pub, stopped as the loading screen is about to sweep up: after
// a real collection the stage is gone. Twice: everyone up, and tapped through quickly (somebody's model still on its way)
import fs from 'fs';
import { launch, newPage, checker, sleep, ROOT } from './lib/game.mjs';
export default async function () {
  const C = checker('lobbyheld'), b = await launch();
  const one = async (what, wait) => { const everyone = /everyone/.test(what); const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route('**/js/letgo.js*', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(ROOT + '/js/letgo.js', 'utf8').replace(/^(export async function sweepNow\(.*\{)$/m, '$1 window.__atSweep = 1; await new Promise(() => {});') }));
    // (the pub isn't put up while they're in the lobby (js/main.js upAhead, 2026-12-28): when it was there in time, PLAY walked straight in, with no sweep to stop at and the game's own 3D counted as the lobby's)
    await p.addInitScript(() => { window.__keepPlace = false; });
    // (every 3D canvas made before the loading screen's up is the lobby's: whether it's still there is asked of the canvas's own 3D, so it's a test with nobody built yet too)
    await p.addInitScript(() => { window.__cx = []; const P = HTMLCanvasElement.prototype, g = P.getContext; P.getContext = function (k) { const c = g.apply(this, arguments); if (c && /webgl/.test(k) && !this.__seen) { this.__seen = 1; if (!document.querySelector('#loadscreen.on')) window.__cx.push(new WeakRef(c)); } return c; }; });
    await p.goto('http://game.local/index.html'); await sleep(wait);
    await p.evaluate(async (everyone) => { const z = (t) => new Promise(r => setTimeout(r, t)), q = (s) => document.querySelector(s); q('.playbtn').click(); await z(500); for (const t0 = performance.now(); everyone && !q('#lob .on3') && performance.now() - t0 < 40000;) await z(100); q('#pick-solo').click(); await z(500); q('.scene[data-id="pub"]').click(); q('.screen[data-s="place"] .bigbtn').click(); await z(600); q('.screen[data-s="mode"] .bigbtn').click(); await z(600); q('#go').click(); }, everyone);
    const at = await p.waitForFunction(() => window.__atSweep, null, { timeout: 60000 }).then(() => true, () => false); await sleep(500);
    const cdp = await p.context().newCDPSession(p); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(200); }
    const r = await p.evaluate(() => ({ was: !!window.__lastStage, held: !!(window.__lastStage && __lastStage.deref()), made: __cx.length, there: __cx.filter(w => { const c = w.deref(); return c && !c.isContextLost(); }).length, kept: __cx.filter(w => w.deref()).length })); console.log(`  lobbyheld ${what}: ${JSON.stringify(r)}`);
    C.ok(at, `${what}: the loading screen never got to its sweep`); C.ok(r.made && (r.was || !everyone), `${what}: nobody was up in the lobby, so nothing was tested: ${JSON.stringify(r)}`); /* (kept: an empty wrapper, its 3D gone, that the browser hasn't let go of: 2 on every version) */ C.ok(!r.there, `${what}: the lobby's 3D canvas is still held as the place is about to be built: ${JSON.stringify(r)}`); C.ok(!r.held, `${what}: the lobby's stage is still held as the place is about to be built`);
    C.ok(!p.errors.length, `${what}: page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); };
  try { await Promise.all([one('everyone up', 24000), one('tapped through quickly', 8000)]); } finally { await b.close(); }
  return C.fails;
}
