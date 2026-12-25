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
//   chance  what a cache keeps depends on the dice (who's in, which props, what had been seen by the time the game ended), so: SEEDS games
//           one after another, each place with several sets of dice, built and let go of by the game's own code with no 3D at all
//           (tests/lib/cacherig.js, a few seconds each). Nothing gone, empty or a dot is ever in a world. And if a cache does slip up,
//           a soft picture (or a flat relief) goes up for that game, and the page doesn't start again
//   next    three pubs in a row, a stop on the menus in between: as each one's build starts, the old world's gone from the page
//           and from the chip, and games 2 and 3 never peak more than a tenth over game 1
// (a place isn't kept from one game to the next here (js/main.js keepPlace): all of it goes, and that's what's measured. GF=tour KEEP=1: kept, and let go of as somewhere else is played)
import fs from 'fs';
import { launch, newPage, checker, sleep, BROWSER, ROOT } from './lib/game.mjs';
import { soloMenus, phonePage, problems, mark } from './lib/memsweep.mjs';
const PARTS = (process.env.GF || 'chance,left,tour,next').split(','), LAZY = process.env.LAZY === '0' ? [] : ['--js-flags=--min-semi-space-size=512 --max-semi-space-size=512 --initial-heap-size=3000'];
const MB = (n) => Math.round((n || 0) / 1e6), LEFT = +(process.env.LEFT || 30);      // (LEFT: MB on the chip once a game's over, besides everybody's skin: those are kept for the next one, 4MB a person on a phone (Ronnie 7), for as many as have been met on this page, and who's met is down to the dice. 90 for the lot was too few for thirteen people, GitHub 2026-12-22. So there's never more of those than people, and the rest has its own limit)
// what's on the chip, and whether the old world's still held, noted as each build starts ("loading: place"), and each game's peak
const WATCH = () => { performance.setResourceTimingBufferSize(5000);
  // (what a killed phone's report would say: js/crash.js writes it down as it goes)
  window.__trail = []; const put = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'rs_run') try { const s = JSON.parse(v).st; if (s !== __trail[__trail.length - 1]) __trail.push(s); } catch (e) {} return put.apply(this, arguments); };
  { const astc = (w, h) => { let n = 0; for (let i = 0; i <= Math.log2(Math.max(w, h)); i++) n += Math.ceil(Math.max(1, w >> i) / 4) * Math.ceil(Math.max(1, h >> i) / 4) * 16; return n; }; window.__small = [[1024, 1024], [1024, 512], [512, 512]].map(([w, h]) => astc(w, h)); }      // (squeezed: js/astc.js)
  window.__skins = () => { let skin = 0, n = 0; if (window.__glmem) for (const e of __glmem.live) { e.skin = [1024 * 1024, 1024 * 512, 512 * 512].some(w => Math.abs(e.sum - w * 4 * 1.33) < 9) || __small.includes(e.sum); if (e.skin) { skin += e.sum; if (!e.thing && (e.sum > 2e6 || (__small.includes(e.sum) && e.sum > 6e5))) n++; } } return { skin, n }; };      // (everybody's skin and surface detail: a phone's sizes, quality.js)
  sessionStorage.setItem('rs_dev', '1'); sessionStorage.setItem('rs_memcap', '40'); let st = window.__crashStep; const B = window.__builds = [], chip = () => window.__glmem ? __glmem.tex + __glmem.buf : 0; look = () => { const G = window.__glmem, x = B[B.length - 1]; if (!G) return; const t = Math.max(G.peak, chip()), k = __skins().skin; G.peak = chip(); if (x) { x.top = Math.max(x.top, t); if (t - k > x.net) { x.net = t - k; x.with = k; } } }; setInterval(look, 50);      // (net: besides everybody's skins)
  Object.defineProperty(window, '__crashStep', { configurable: true, get: () => st, set(v) { if (v !== st && v === 'loading: place') { look(); B.push({ chip: chip(), skin: __skins().skin, top: 0, net: 0, old: !!(window.__lastScene && window.__lastScene.deref()), swept: window.__sweptIn }); } st = v; } }); };
// (whatever the chip still has queued up is drawn first: on a slow machine with no real graphics chip that's a minute's worth of frames, and the first
// thing to ask it a question, leaving or not, waits for the lot (GitHub, 2026-12-22: 105s "to leave"). ms: the page's own time, and per step)
const leave = (p) => p.evaluate(() => { const q0 = performance.now(), gl = RS.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); const queued = Math.round(performance.now() - q0), was = __glmem.tex + __glmem.buf;
  // (a picture on something that isn't a person is no skin, whatever its size: the cans' labels and the food's shared picture, squeezed, are to the byte the size of one, and they're kept for the next game on purpose. Not counted with the people, that is: LEFT was set with their 6MB left out, and still is)
  RS.scene.traverse(o => { if (!o.isSkinnedMesh) for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k], w = t && t.isTexture && RS.renderer.properties.get(t).__webglTexture, e = w && __glmem.of(w); if (e) e.thing = true; } });
  const t0 = performance.now(); window.__gameExit('title'); const by = {}, { skin, n } = __skins(); for (const e of __glmem.live) if (!e.skin) { const k = Math.round(e.sum / 1e3) + 'KB'; by[k] = (by[k] || 0) + 1; }
  const met = new Set(performance.getEntriesByType('resource').map(e => e.name.split('?')[0]).filter(u => /\/assets\/(squad\/)?[^/]+\.glb$/.test(u))).size, rest = Object.entries(by).sort((a, b) => parseInt(b[0]) * b[1] - parseInt(a[0]) * a[1]).slice(0, 14).map(e => e[1] + 'x' + e[0]).join(' ');
  return { was, skin, n, met, rest, tex: __glmem.tex, buf: __glmem.buf, ms: Math.round(performance.now() - t0), free: window.__lastFree, queued, steps: Object.entries(window.__lastExit || {}).filter(e => e[1] > 4).map(e => e.join(' ')).join(', ') }; });
const blanks = (p) => p.evaluate(() => { const n = window.__memNet(false); return { n: n.blank, what: n.blanks.slice(0, 5) }; });

// the page, on the menus. The safety net (main.js __memNet: a fresh page for a 4th place, or a big heap) held off: every game on the one page
async function open(b) {
  const p = await phonePage(b); await p.addInitScript(WATCH); await p.addInitScript((k) => { window.__keepPlace = k; }, process.env.KEEP === '1'); p.loads = 0; p.on('load', () => p.loads++); await p.goto('http://game.local/index.html', { timeout: 240000 }); await sleep(2500);
  await p.waitForFunction(() => window.__memNet, null, { timeout: 60000 });      // (main.js comes in after the title: taken over before it was there, the game's own safety net was put back over this one, and started the page again: 'next', and 'tour' at a 4th place)
  await p.evaluate(() => { const f = window.__memNet; window.__memNet = (...a) => { const o = f(...a); o.why = ''; return o; }; }); return p;
}
async function chance(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), map = fs.readFileSync(ROOT + '/index.html', 'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
  await p.route('http://game.local/__rig', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' + map + '<body><script type="module" src="/__rig.js"></script>' })); await p.route('http://game.local/__rig.js', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(ROOT + '/tests/lib/cacherig.js', 'utf8') }));
  await p.goto('http://game.local/__rig'); if (!(await p.waitForFunction(() => window.rigReady, null, { timeout: 120000 }).then(() => 1, () => 0))) { C.ok(false, 'chance: the rig never loaded: ' + p.errors.join(' | ')); return; } const N = +(process.env.SEEDS || 30), first = +(process.env.SEED0 || 1), PL = ['pub', 'garden', 'shop', 'restaurant', 'pub', 'shop', 'bedroom', 'grid'], seen = [1, 0.6, 1, 0.25, 0]; let was = 'nothing', bad = 0; const t0 = Date.now();
  let a = first * 7919; const d = (n) => (a = (a * 16807 + 11) % 2147483647) % n;
  for (let i = 0; i < N; i++) { const g = { place: i % 5 === 1 ? was : PL[d(PL.length)], seed: i % 4 === 3 ? 7 : first * 1000 + i, seen: seen[d(seen.length)] }; if (!i || g.place === 'nothing') g.place = 'pub';      // (the same place twice running, the same dice twice: both found one)
    const r = await p.evaluate(async (g) => { try { return await rigGame(g); } catch (e) { return { err: String(e.stack).slice(0, 400) }; } }, g), at = `chance ${i + 1}, ${was} to ${g.place} (dice ${g.seed}, ${g.seen * 100}% seen)`; was = g.place;
    if (r.err) { C.ok(false, `${at}: ${r.err}`); break; } if (r.found.length || r.late.length || r.blank) bad++; C.ok(!r.found.length, `${at}: gone with an earlier game, and handed out again: ${r.found.slice(0, 4).join(' ; ')} (${r.found.length})`); C.ok(!r.blank, `${at}: the safety net caught ${r.names.join(' ; ')}`); C.ok(!r.late.length, `${at}: gone, and wanted later on: ${r.late.slice(0, 4).join(' ; ')}`); }
  for (const cheat of ['picture', 'relief']) { await p.evaluate(() => rigGame({ place: 'garden', seed: 3 })); const r = await p.evaluate((cheat) => rigGame({ place: 'garden', seed: 4, cheat }), cheat), s = r.stand; C.ok(r.blank === 1 && s.again === 0 && (cheat === 'relief' ? !s.bump : s.map && s.map[0] > 1 && s.map[2]), `chance: a cache that slips up (${cheat}): it should be told of and made do with, not a fresh page: ${JSON.stringify([r.blank, s])}`); }
  console.log(`  gamefree chance: ${N} games in ${Math.round((Date.now() - t0) / 1000)}s, ${bad} with something gone in them`); C.ok(!p.errors.length, 'chance: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
}
async function left(C, b) {
  const p = await open(b);
  let k = 0; for (const [pl, md] of (process.env.GAMES || 'pub:everyone,pub:roam,shop:roam,shop:roam,garden:roam').split(',').map(g => g.split(':'))) { k++;
    const m = mark(p); await soloMenus(p, pl, md); await p.evaluate(() => { for (let i = 0; i < 20; i++) RS.sim(1 / 30); }); await sleep(1500);
    const bl = await blanks(p), r = await leave(p), now = r.tex + r.buf - r.skin;
    console.log(`  gamefree ${k}. ${pl} ${md}: chip ${MB(r.was)}MB playing, ${MB(r.tex + r.buf)}MB the moment it ends (${r.n} skins of ${r.met} people met ${MB(r.skin)}, other pictures ${MB(r.tex - r.skin)}: ${r.rest}, shapes ${MB(r.buf)}), in ${r.ms}ms (${r.steps}; the chip's queue before it ${r.queued}ms); ${JSON.stringify(r.free)}`);
    C.ok(now <= (LEFT + (pl === 'shop' ? 50 : 0)) * 1e6, `${k}. ${pl} ${md}: ${MB(now)}MB besides the skins still on the graphics chip once the game's over (of ${MB(r.was)}MB; ${LEFT + (pl === 'shop' ? 50 : 0)} at most): the next world's built on top of it`); C.ok(r.n <= r.met, `${k}. ${pl} ${md}: ${r.n} pictures the size of a skin, and only ${r.met} people met`);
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
  const p = await open(b); await p.evaluate(() => { window.__reseed = () => { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.min(0.9999999, ((t ^ (t >>> 14)) >>> 0) / 4294967296 + n * 2e-7); }; n++; }; let n = 0; });      // (n: a hair's difference each time. three.js makes its uuids with these dice too, and two games with the very same dice had two pictures with the same uuid: a cache gave game 3 one from game 2, on GitHub, 2026-12-22. The same squad and the same dice in all three: each person you've met keeps 4MB of skin on the chip, which isn't what this is about)
  for (let k = 0; k < 3; k++) { await p.evaluate(() => window.__reseed()); await soloMenus(p, 'pub', 'everyone'); await p.evaluate(() => { for (let i = 0; i < 20; i++) RS.sim(1 / 30); }); await sleep(1500); await leave(p); await sleep(2500); }
  const B = await p.evaluate(() => window.__builds), T = await p.evaluate(() => window.__trail);
  const want = ['loading: squad', 'loading: place', 'leaving the game', /^menu/, 'loading: squad, game 2 on the page', 'loading: clearing up, game 2 on the page', 'loading: place, game 2 on the page', 'leaving the game, game 2 on the page', 'loading: clearing up, game 3 on the page', 'loading: place, game 3 on the page']; let at = 0; for (const s of T) if (at < want.length && (want[at].test ? want[at].test(s) : want[at] === s)) at++;
  C.ok(at === want.length, `a phone that closed the page wouldn't say where it was: after ${want[at - 1]} no ${want[at]} in ${T.join(' | ')}`);
  console.log('  gamefree three pubs: ' + B.map((x, i) => `game ${i + 1}: ${MB(x.chip)}MB on the chip as its build starts (skins ${MB(x.skin)}), old world ${x.old ? 'STILL HERE' : 'gone'} (${x.swept == null ? '-' : x.swept} rounds), peak ${MB(x.top)}MB, ${MB(x.net)} of it besides the skins`).join('; '));
  C.ok(B.length === 3, `three builds expected, ${B.length}`);
  B.forEach((x, i) => { if (!i) return; C.ok(!x.old, `game ${i + 1}: the last world's still held as its build starts`); C.ok(x.chip - x.skin <= LEFT * 1e6, `game ${i + 1}: ${MB(x.chip - x.skin)}MB of the last game, besides the skins, still on the chip as its build starts (${LEFT} at most)`);
    C.ok(x.net <= B[0].net * 1.1, `game ${i + 1} peaks at ${MB(x.net)}MB on the chip besides the skins, more than a tenth over game 1's ${MB(B[0].net)}MB`); });
  const e = problems(p); C.ok(!e.length, e.join(' | ')); await p.context().close();
}
export default async function () {
  const C = checker('gamefree');
  for (const k of PARTS) { const b = await launch({ args: BROWSER === 'chromium' && !/tour|chance/.test(k) ? LAZY : [] }); try { const f = { chance, left, tour, next }[k]; if (!f) { C.ok(false, 'no part ' + k); continue; } try { await f(C, b); } catch (e) { C.ok(false, `${k}: ${String(e.stack || e).slice(0, 400)}`); } }
  finally { await b.close().catch(() => {}); } }
  return C.fails;
}
