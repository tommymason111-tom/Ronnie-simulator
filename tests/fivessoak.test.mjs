// KICK ABOUT, played for a while the way somebody would (an upright phone), with the buttons they'd tap. Each part's a page of its
// own, from the title and back out to it, under 88 s. SK= picks:
//   play  a match, AGAIN, NEW SIDES and another, out
//   whole a two-minute match, every second of it (faster than life), out
//   cup   THE RONNIE CUP, all three ties won, out
//   pub   a match, out, the pub's free roam, out          back  the pub, out, a match, out
//   twice a match and out, twice over (VISITS=3: 88 s and more here): what's held on the title each time
// It prints every stop over STOP (250 ms) with what was on, and what's held (after a sweep) in the menus and between matches. It
// fails on a page error, a match that never ends, a last game still held, a stop over STOP of the page's own in Kick About, or more than KEEP (6 MB) more held on the title after
// the last visit than after the first, once 3.5 MB is let off for each player who hadn't been in before (their hands are made once and
// kept for good, whatever the game: sixteen of them at the most).
// A stop is judged on what the page's own code did in it: drawn in software, every frame here stops the page for 100 to 300 ms (98% of
// it the browser's, by its profiler), and the lumps the test runs a match on in are its own. Both are left out, the drawn ones counted.
import { launch, phonePage, meter, soloMenus, problems, sleep, MB, MiB } from './lib/memsweep.mjs';
import { checker, launch as plain, newPage } from './lib/game.mjs';
const PARTS = (process.env.SK || 'play,whole,cup,pub,back,twice').split(','), STOP = +(process.env.STOP || 250), KEEP = +(process.env.KEEP || 6);

export default async function () {
  const C = checker('fivessoak');
  for (const part of PARTS) {
    const light = ['pub', 'back', 'whole'].includes(part), b = await (light ? plain() : launch()), t0 = Date.now(), log = (...a) => console.log(`  ${part} ${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a);
    try {
      const p = light ? await newPage(b, { width: 390, height: 844, mobile: true }) : await phonePage(b, { dsf: 1 }), met = new Set(), F = (f, a) => p.evaluate(f, a), till = (f, a, ms = 40000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
      // the stops, what was on at the time, and how long of each went on drawing
      await p.addInitScript(() => { const S = window.__sk = { l: [], at: [], sc: [], mine: [], w: 'menus' }; window.__run = (s) => { const t = performance.now(); try { RS.sim(s, 1 / 30); } finally { S.mine.push([t, performance.now() - t]); } }; new PerformanceObserver(l => { for (const e of l.getEntries()) S.l.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
        new PerformanceObserver(l => { for (const e of l.getEntries()) for (const x of e.scripts || []) if (x.duration > 20) S.sc.push([x.startTime, x.duration, (x.sourceFunctionName || x.invoker || '?') + ' ' + String(x.sourceURL || '').split('/').pop().split('?')[0]]); }).observe({ type: 'long-animation-frame', buffered: true });
        setInterval(() => { const R = window.RS, f = R && R.director && R.director.fives; if (R) S.been = 1; const w = !R ? S.been ? 'the menus, back from it' : 'the menus, first' : !document.body.classList.contains('ready') ? 'loading' : f ? 'Kick About ' + f.state + (f.match && f.state === 'match' ? ' ' + f.match.phase : '') + (f.replay ? ' replay' : '') : (R.room && R.room.placeId) || 'game'; if (w !== S.w || !S.at.length) S.at.push([Math.round(performance.now()), S.w = w]); }, 5); });
      await p.goto('http://game.local/index.html', { timeout: 60000, waitUntil: 'domcontentloaded' }); await till(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, 60000); await sleep(1200); await p.keyboard.press('Shift');
      // (the pub, back and whole are weighed by the browser's own count alone: with the meter's hooks in, the pub takes a minute to load here)
      const m = light ? null : await meter(b, p), cd = light && await p.context().newCDPSession(p), rows = {}, held = async (k) => {
        if (light) { for (let i = 0; i < 3; i++) { await cd.send('HeapProfiler.collectGarbage'); await sleep(250); } const h = await cd.send('Runtime.getHeapUsage'), g = await F(() => { const n = window.__memNet(false); return `${n.geo} shapes, ${n.tex} pictures, ${n.prog} shaders`; }), js = h.usedSize, ab = h.backingStorageSize || 0; log(`${k}: held ${MB(js + ab)} MB (js ${MB(js)}, arrays ${MB(ab)}), ${g}`); return rows[k] = { all: (js + ab) / 1e6 }; }
        let s = null; for (let i = 0; i < 6 && !s; i++) s = await m.settled(); const z = await m.settled(); if (z) s = z; if (!s) throw new Error('nothing to weigh: ' + k); const r = rows[k] = { all: s.est / 1e6, tab: MiB(s.anon), nodes: s.nodes, on: s.listeners }; log(`${k}: held ${MB(s.est)} MB (js ${MB(s.js)}, arrays ${MB(s.ab)}, graphics ${MB(s.gpu)}, canvases ${MB(s.cv)}), the tab ${r.tab} MB, ${s.nodes} elements, ${s.listeners} listeners`); return r; };
      const tap = async (a) => { const ok = await till((a) => { const e = document.querySelector(`#fv [data-a="${a}"]`); return e && !e.disabled && e.checkVisibility(); }, a); if (!ok) throw new Error(`no ${a} button: ${await F(() => RS.director.fives && RS.director.fives.state)}`); await F((a) => document.querySelector(`#fv [data-a="${a}"]`).click(), a); };
      const state = (s) => till((s) => { const f = RS.director.fives; return f && f.state === s; }, s), step = async (s) => { for (let t = 0; t < s; t += 0.5) await F(() => __run(0.5)); };
      // the line-up, KICK OFF, a bit of play (a thumb on the stick, PASS and SHOOT), then the last seconds of it (won: by you); whole: all of it
      const match = async (n, { win = false, whole = false } = {}) => {
        for (const id of await F(() => RS.director.fives.sides.flat())) met.add(id); if (!await F(() => RS.director.fives.state === 'match')) await tap('start').catch(async (e) => { if (!await F(() => RS.director.fives.state === 'match')) throw e; });      // (a slow machine: the line-up's own clock can beat us to it)
         if (!await till(() => { const f = RS.director.fives; return f.state === 'match' && f.match.phase === 'play'; })) { C.ok(false, `${n}: never kicked off`); return; }
        const thumbs = () => F(() => { const f = RS.director.fives; f.C.x = Math.sin(f.match.t) * 0.8; f.C.y = 0.8; const k = Math.floor(f.match.t) % 3 ? 'pass' : 'shoot'; f.down(k); __run(0.2); f.up(k); });
        for (let i = 0; i < 4; i++) { await thumbs(); await sleep(150); }
        if (whole) for (let k = 0; k < 900 && await F(() => RS.director.fives.match.phase !== 'full'); k++) { if (k % 4 === 0) await thumbs(); await F(() => { const f = RS.director.fives; __run(2.4); if (f.match.phase === 'goal') f.skip(); }); }
        else await F((win) => { const f = RS.director.fives, m = f.match; if (win) m.score = f.side ? [0, 2] : [2, 0]; else if (m.score[0] === m.score[1]) m.score[0]++; m.half = 2; m.phase = 'play'; m.shot = null; m.added = 0; m.clock = m.len - 0.4; m.calm = m.shy = 0; m.ball.owner = f.me; }, win);
        for (let k = 0; k < 60 && await F(() => RS.director.fives.state === 'match'); k++) { await step(1); await F(() => { const f = RS.director.fives; if (f.state === 'match' && f.match.phase === 'full') f.skip(); }); }
        const s = await F(() => { const f = RS.director.fives; return f.state + ' ' + (f.match ? f.match.score.join('-') : ''); }); C.ok(!s.startsWith('match'), `${n} never ended: ${s}`); log(`${n}: ${s}`); };
      const home = async () => { const ok = await till(() => { const s = document.querySelector('#start .screen.on'); return !!(s && ['title', 'players'].includes(s.dataset.s) && !window.RS && !document.body.classList.contains('ready')); }); C.ok(ok, 'never got back to the title'); await sleep(1200); };
      const out = async () => { await F(() => document.getElementById('menu-btn').click()); await sleep(400); await F(() => document.getElementById('pause-quit').click()); await home(); };
      const gone = async (k) => { const o = await F(() => ({ live: window.__life.stats().live, scene: !!(window.__lastScene && window.__lastScene.deref()), fv: document.querySelectorAll('#fv').length })); C.ok(!o.scene && !o.fv && !Object.values(o.live).some(Boolean), `${k}: the last game's still held: ${JSON.stringify(o)}`); };
      const fives = async () => { await soloMenus(p, 'cage', 'fives'); C.ok(await state('pick'), 'Kick About never opened'); log('picking sides'); };
      if (part === 'play') {
        await fives(); await tap('kick'); await match('match 1'); await held('after match 1');
        await tap('again'); await match('AGAIN'); await tap('sides'); await state('pick'); await tap('how:shuffle'); await tap('kick'); await match('NEW SIDES'); await held('after match 3'); await tap('leave'); await home(); await held('the title after it'); await gone('play');
      } else if (part === 'whole') {
        await fives(); await F(() => RS.director.fives.act('opt', 'mins=2')); await tap('done'); await tap('kick'); await match('the whole match', { whole: true }); await tap('leave'); await home(); await held('the title after it'); await gone('the whole match');
      } else if (part === 'cup') {
        await fives(); await tap('cup'); await state('cup');
        for (let r = 1; r <= 3; r++) { await tap('cupgo'); await match(['the first tie', 'the semi', 'the final'][r - 1], { win: true }); await till(() => RS.director.fives.state !== 'match'); if (await F(() => RS.director.fives.state === 'full')) await tap('cup'); await state('cup'); }
        C.ok(await F(() => RS.director.fives.cup && RS.director.fives.cup.over > 0), `the cup wasn't won: ${await F(() => JSON.stringify(RS.director.fives.cup && [RS.director.fives.cup.round, RS.director.fives.cup.over]))}`);
        await held('after the cup'); await tap('cupback'); await state('pick'); await tap('back'); await home(); await held('the title after it'); await gone('the cup');
      } else if (part === 'pub') {
        await fives(); await tap('kick'); await match('match 1'); await out(); await held('the title after Kick About'); await gone('Kick About');
        await soloMenus(p, 'pub', 'roam'); log('in the pub'); await out(); await held('the title after the pub'); await gone('the pub');
      } else if (part === 'back') {
        await soloMenus(p, 'pub', 'roam'); log('in the pub'); await out(); await held('the title after the pub'); await gone('the pub');
        await fives(); await tap('kick'); await match('match 1'); await out(); await held('the title after Kick About'); await gone('Kick About');
      } else {
        const T = [], V = +(process.env.VISITS || 2); let n1 = 0; for (let k = 1; k <= V; k++) { await fives(); await tap('kick'); await match('visit ' + k); await out(); T.push(await held('the title after visit ' + k)); if (k === 1) n1 = met.size; await gone('visit ' + k); }
        const more = T[V - 1].all - T[0].all, fresh = met.size - n1; log(`${more.toFixed(1)} MB more after visit ${V} than the first, with ${fresh} players who hadn't been in before`); C.ok(more < KEEP + fresh * 3.5, `${more.toFixed(1)} MB more held on the title after visit ${V} than the first (${fresh} new players)`);
      }
      const S = await F(() => __sk), lap = (L, t, d) => L.reduce((n, [s, k]) => n + Math.max(0, Math.min(t + d, s + k) - Math.max(t, s)), 0), by = {}; let drawn = 0, most = 0, in5 = [];
      for (const [t, d] of S.l) { let w = ''; for (const [a, n] of S.at) if (a <= t + d) w = n; else break; const L = S.sc.filter(x => x[0] < t + d && x[0] + x[1] > t).map(x => [Math.round(x[1] - lap(S.mine, x[0], x[1])), x[2]]).sort((x, y) => y[0] - x[0]), own = L.reduce((n, x) => n + x[0], 0);
        if (own >= STOP) { (by[w] || (by[w] = [])).push(`${own} (${L[0][1]})`); if (/^Kick About/.test(w)) in5.push(`${own} ms at ${w}: ${L[0][1]}`); } else if (d - lap(S.mine, t, d) >= STOP) { drawn++; most = Math.max(most, Math.round(d - lap(S.mine, t, d))); } }
      log(`stops over ${STOP} ms of the page's own: ${Object.entries(by).map(([w, l]) => `${w}: ${l.slice(0, 8).join(', ')}${l.length > 8 ? ` and ${l.length - 8} more` : ''}`).join('; ') || 'none'}; ${drawn} more were the picture being drawn in software${drawn ? ` (the longest ${most})` : ''}`);
      C.ok(!in5.length, `${part}: the page stopped for ${in5.slice(0, 4).join('; ')}`);
      const bad = problems(p).filter(x => !/ResizeObserver loop/.test(x));      // (a browser's note that a box changed size twice in a frame: the loading card's or the menus', not a fault)
      C.ok(!bad.length, `${part}: ${bad.join(' | ')}`); if (m) m.close();
    } finally { await b.close(); }
  }
  return C.fails;
}
