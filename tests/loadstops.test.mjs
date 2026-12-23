// LOADING NEVER STOPS THE PAGE FOR LONG (js/breath.js, js/crew.js, js/drawturns.js, shaderwarm.js warmFirst): a place used to
// be built in one go, the page stopped dead behind its loading screen (crash reports: 14 s on an iPhone, 16 to 20 s on an
// iPad; here 22.7 s in the pub on 2.31.476, with no slowdown). Now it's built in turns. Each place loaded on an upright phone, and the
// longest single stop (the browser's own "longtask" list): under LIMIT ms while the place is made, and under DRAW ms once it's
// being drawn for the first time (main.js firstReady, till you can play), where a stop is mostly the software drawing.
// The limits go up with how slow this machine is (a fixed sum, timed in the page as it opens), never down.
// PLACES=pub,shop   LIMIT=n   DRAW=n   Simulated: the drawing's done in software here, which makes stops a real chip wouldn't have.
import { launch, newPage, checker } from './lib/game.mjs';
const PLACES = (process.env.PLACES || 'pub,shop,garden,restaurant').split(','), LIMIT = +(process.env.LIMIT || 1200), DRAW = +(process.env.DRAW || 4500);

export default async function () {
  const C = checker('loadstops'), b = await launch();
  try {
    for (const place of PLACES) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await p.addInitScript(() => {
          const S = window.__stops = { list: [], sum: 0 }; let step; const t = performance.now(); let a = 1; for (let i = 0; i < 3e7; i++) a = Math.imul(a ^ i, 16777619); S.a = a; S.sum = performance.now() - t; S.from = performance.now();
          new PerformanceObserver(l => { for (const e of l.getEntries()) S.list.push([Math.round(e.startTime), Math.round(e.duration), step || '']); }).observe({ type: 'longtask', buffered: true });
          Object.defineProperty(window, '__crashStep', { get: () => step, set(v) { step = v; if (v === 'loading: place' && !S.place) S.place = performance.now(); } }); });
        await p.goto(`http://game.local/index.html?go=1&place=${place}&mode=roam`, { timeout: 240000 });
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 240000, polling: 250 });
        const r = await p.evaluate(() => new Promise(res => setTimeout(() => res({ ...window.__stops, end: performance.now(), first: (performance.getEntriesByName('first: start')[0] || {}).startTime || 1e9 }), 100)));
        const slow = Math.max(1, r.sum / 60), top = (f) => r.list.filter(x => x[0] + x[1] > r.place && f(x[0])).sort((x, y) => y[1] - x[1]), built = top(t => t < r.first), drawn = top(t => t >= r.first);
        console.log(`  ${place}: longest stops making it ${built.slice(0, 4).map(x => x[1]).join(', ')} ms (limit ${Math.round(LIMIT * slow)}), first drawing it ${drawn.slice(0, 4).map(x => x[1]).join(', ')} ms (limit ${Math.round(DRAW * slow)}); playable at ${(r.end / 1000).toFixed(1)} s; the sum took ${Math.round(r.sum)} ms`);
        C.ok(r.place > 0, `${place}: never got to building the place, so nothing was measured`);
        for (const [what, L, max] of [['making it', built, LIMIT * slow], ['first drawing it', drawn, DRAW * slow]])
          C.ok(!L.length || L[0][1] <= max, `${place}: ${what}, the page stopped for ${L[0] && L[0][1]} ms in one go ("${L[0] && L[0][2]}", ${L[0] && L[0][0]} ms in): over ${Math.round(max)}. Whatever takes that long needs a turn in the middle: if (late()) await breath();`);
        C.ok(!p.errors.length, `${place}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
