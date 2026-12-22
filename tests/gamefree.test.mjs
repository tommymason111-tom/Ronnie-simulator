// A GAME GIVES ITS MEMORY BACK THE MOMENT IT ENDS, before the next one's built (2026-12-22: an iPhone closed the page at "loading:
// place" of a room's second game, everyone back in the lobby in between. The last pub, ~300MB of it on the graphics chip, was
// still there while the next was built: it waited for the browser to clean up, which a phone sat in a lobby sees no reason to).
// Upright phone. The browser's own sweeping is held off as far as it can be (LAZY: a very big young heap, and a heap that thinks it has
// 3GB), so this measures what the game lets go of, not the browser's luck. GF= picks the parts:
//   left    the pub's whole squad, out to the title: what's on the chip the moment it ends (js/memory.js goNow), LIMBO's share of
//           it, and that nothing let go of by hand was wanted again: into the pub again, Lidl twice (one sheet of products
//           for both), the garden (the sheet gone), and no picture blank
//   tour    every place after every other, a Date Night, S&D and a squad game among them, then all of them again: nothing let go of
//           by hand is ever wanted again (a cache that handed out what went with the last game), and the page never loads again
//   next    three pubs in a row, a stop on the menus in between: as each one's build starts, the old world's gone from the page
//           and from the chip, and games 2 and 3 never peak more than a tenth over game 1
import { launch, checker, sleep, BROWSER } from './lib/game.mjs';
import { soloMenus, phonePage, problems, mark } from './lib/memsweep.mjs';
const PARTS = (process.env.GF || 'left,tour,next').split(','), LAZY = process.env.LAZY === '0' ? [] : ['--js-flags=--min-semi-space-size=512 --max-semi-space-size=512 --initial-heap-size=3000'];
const MB = (n) => Math.round((n || 0) / 1e6), LEFT = +(process.env.LEFT || 90);      // (LEFT: MB on the chip once a game's over: the squad's models, kept for the next one, and the renderer's own)
// what's on the chip, and whether the old world's still held, noted as each build starts ("loading: place"), and each game's peak
const WATCH = () => { sessionStorage.setItem('rs_dev', '1'); sessionStorage.setItem('rs_memcap', '40'); let st = window.__crashStep, top = 0; const B = window.__builds = [], chip = () => window.__glmem ? __glmem.tex + __glmem.buf : 0; setInterval(() => { top = Math.max(top, chip()); if (B.length) B[B.length - 1].top = Math.max(B[B.length - 1].top, top); }, 50);
  Object.defineProperty(window, '__crashStep', { configurable: true, get: () => st, set(v) { if (v !== st && v === 'loading: place') { const G = window.__glmem; if (G) { if (B.length) B[B.length - 1].top = Math.max(B[B.length - 1].top, G.peak); G.peak = chip(); } top = 0; B.push({ chip: chip(), top: 0, old: !!(window.__lastScene && window.__lastScene.deref()), swept: window.__sweptIn }); } st = v; } }); };
// (whatever the chip still has queued up is drawn first: on a slow machine with no real graphics chip that's a minute's worth of frames, and the first
// thing to ask it a question, leaving or not, waits for the lot (GitHub, 2026-12-22: 105s "to leave"). ms: the page's own time, and per step)
const leave = (p) => p.evaluate(() => { const q0 = performance.now(), gl = RS.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const queued = Math.round(performance.now() - q0), was = __glmem.tex + __glmem.buf; const t0 = performance.now(); window.__gameExit('title'); return { was, tex: __glmem.tex, buf: __glmem.buf, ms: Math.round(performance.now() - t0), free: window.__lastFree, queued, steps: Object.entries(window.__lastExit || {}).filter(e => e[1] > 4).map(e => e.join(' ')).join(', ') }; });
const blanks = (p) => p.evaluate(() => { const n = window.__memNet(false); return { n: n.blank, what: n.blanks.slice(0, 5) }; });

// the page, on the menus. The safety net (main.js __memNet: a fresh page for a 4th place, or a big heap) held off: every game on the one page
async function open(b) {
  const p = await phonePage(b); await p.addInitScript(WATCH); p.loads = 0; p.on('load', () => p.loads++); await p.goto('http://game.local/index.html', { timeout: 240000 }); await sleep(2500);
  await p.evaluate(() => { const f = window.__memNet; window.__memNet = (...a) => { const o = f(...a); o.why = ''; return o; }; }); return p;
}
async function left(C, b) {
  const p = await open(b);
  let k = 0; for (const [pl, md] of [['pub', 'everyone'], ['pub', 'roam'], ['shop', 'roam'], ['shop', 'roam'], ['garden', 'roam']]) { k++;
    const m = mark(p); await soloMenus(p, pl, md); await p.evaluate(() => { for (let i = 0; i < 20; i++) RS.sim(1 / 30); }); await sleep(1500);
    const bl = await blanks(p), r = await leave(p), now = r.tex + r.buf;
    console.log(`  gamefree ${k}. ${pl} ${md}: chip ${MB(r.was)}MB playing, ${MB(now)}MB the moment it ends (pictures ${MB(r.tex)}, shapes ${MB(r.buf)}), in ${r.ms}ms (${r.steps}; the chip's queue before it ${r.queued}ms); ${JSON.stringify(r.free)}`);
    C.ok(now <= (LEFT + (pl === 'shop' ? 50 : 0)) * 1e6, `${k}. ${pl} ${md}: ${MB(now)}MB still on the graphics chip once the game's over (of ${MB(r.was)}MB; ${LEFT + (pl === 'shop' ? 50 : 0)} at most): the next world's built on top of it`);
    C.ok(!bl.n, `${k}. ${pl} ${md}: ${bl.n} picture(s) or shape(s) wanted again after they'd gone with their game: ${bl.what.join(' ; ')}`);
    const e = problems(p, m); C.ok(!e.length, `${k}. ${pl} ${md}: ${e.join(' | ')}`); await sleep(1500); }
  await p.context().close();
}
async function tour(C, b) {
  const p = await open(b);
  const T = (process.env.TOUR || 'pub/everyone,pub/snd,garden/roam,shop/roam,restaurant/date,pub/roam,shop/everyone,garden/everyone,restaurant/roam,garden/prophunt,pub/date,restaurant/date,shop/snd,pub/everyone').split(',').map(x => x.split('/'));
  let k = 0, was = 'the menus'; for (const [pl, md] of T) { k++; const m = mark(p), at = `${k}. ${was} to ${pl} ${md}`; try { await soloMenus(p, pl, md); } catch (e) { C.ok(false, `${at}: never started: ${String(e).slice(0, 160)}`); break; }
    await p.evaluate(() => { for (let i = 0; i < 60; i++) RS.sim(1 / 30); }); await sleep(2500); const bl = await blanks(p), r = await leave(p), seen = new Set(); was = pl;
    console.log(`  gamefree ${at}: ${MB(r.was)}MB playing, ${MB(r.tex + r.buf)}MB once it's over, by hand ${r.free && r.free.now}, wanted again ${bl.n}`);
    C.ok(!bl.n, `${at}: ${bl.n} wanted again after they'd gone with an earlier game: ${bl.what.join(' ; ')}`); C.ok(p.loads === 1, `${at}: the page loaded again (${p.loads})`); const e = problems(p, m).filter(x => !seen.has(x)); C.ok(!e.length, `${at}: ${e.join(' | ')}`); if (p.loads > 1) break; await sleep(1200); }
  await p.context().close();
}
async function next(C, b) {
  const p = await open(b); await p.evaluate(() => { window.__reseed = () => { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }; });      // (the same squad and the same dice in all three: each person you've met keeps ~4MB of skin on the chip, 15 of them at most, which isn't what this is about)
  for (let k = 0; k < 3; k++) { await p.evaluate(() => window.__reseed()); await soloMenus(p, 'pub', 'everyone'); await p.evaluate(() => { for (let i = 0; i < 20; i++) RS.sim(1 / 30); }); await sleep(1500); await leave(p); await sleep(2500); }
  const B = await p.evaluate(() => window.__builds);
  console.log('  gamefree three pubs: ' + B.map((x, i) => `game ${i + 1}: ${MB(x.chip)}MB on the chip as its build starts, old world ${x.old ? 'STILL HERE' : 'gone'} (${x.swept == null ? '-' : x.swept} rounds), peak ${MB(x.top)}MB`).join('; '));
  C.ok(B.length === 3, `three builds expected, ${B.length}`);
  B.forEach((x, i) => { if (!i) return; C.ok(!x.old, `game ${i + 1}: the last world's still held as its build starts`); C.ok(x.chip <= LEFT * 1e6, `game ${i + 1}: ${MB(x.chip)}MB of the last game still on the chip as its build starts (${LEFT} at most)`);
    C.ok(x.top <= B[0].top * 1.1, `game ${i + 1} peaks at ${MB(x.top)}MB on the chip, more than a tenth over game 1's ${MB(B[0].top)}MB`); });
  const e = problems(p); C.ok(!e.length, e.join(' | ')); await p.context().close();
}
export default async function () {
  const C = checker('gamefree');
  for (const k of PARTS) { const b = await launch({ args: BROWSER === 'chromium' && k !== 'tour' ? LAZY : [] }); try { const f = { left, tour, next }[k]; if (!f) { C.ok(false, 'no part ' + k); continue; } try { await f(C, b); } catch (e) { C.ok(false, `${k}: ${String(e.stack || e).slice(0, 400)}`); } }
  finally { await b.close().catch(() => {}); } }
  return C.fails;
}
