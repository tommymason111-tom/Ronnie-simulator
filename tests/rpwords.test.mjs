// RUN THE PUB's TO DO (and ORDERS) grow while big words are up, on the smallest phones, an upright one and one on its side: every frame, the words (js/band.js)
// on neither list, opening, open and shutting. SIZES=320x568,375x667 (two at a go in 90 s)
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('rpwords'), b = await launch();
  try {
    const S = (process.env.SIZES || '320x568,375x667,390x844,844x390').split(',').map(s => s.split('x').map(Number)), p = await newPage(b, { width: S[0][0], height: S[0][1], mobile: true });
    await startGame(p, { place: 'pub', mode: 'runpub' }); await p.waitForFunction(() => RS.director.runpub && !document.querySelector('#loadscreen.on') && !RS.opening.on, null, { timeout: 60000 });
    await p.evaluate(() => { RS.renderer.render = () => {}; });      // (only the page is looked at: many frames a second, as on a phone)
    for (const [w, h] of S) { await p.setViewportSize({ width: w, height: h }); await sleep(900);
      const r = await p.evaluate(async () => { const J = RS.director.runpub.jobs, o = RS.opening, out = [], tall = [], fr = () => new Promise(q => requestAnimationFrame(q)); const items = J.items; let n = 0; const T = (i) => ({ icon: '', title: ['TWO LADS SCRAPPING', 'THE FUSE HAS GONE', 'A PINT\'S GONE OVER', 'TOILETS BLOCKED'][i % 4], how: 'Go to the orange marker and mop it up (stand there)', k: 0.5, col: '#f80' });
        J.items = () => Array.from({ length: n }, (_, i) => T(i)); J.job = null; J.drawT = 0; await fr(); await fr(); o.cut(); RS.showBanner('RUN THE PUB', 'Friday night. Serve the punters');
        // (three more things to do while it opens, one more each while it's open and while it shuts)
        const t0 = performance.now(); let shut = 0, fN = 0; for (let f = 0; f < 900 && o.on && performance.now() - t0 < 15000; f++) { const was = n; if (o.shown && n < 2) n = 2; if (o.T < 1.6 && o.st === 'in' && n < 3) n = 3; if (o.st === 'out' && !shut) { shut = 1; n = 4; } if (n !== was) J.drawT = 0; await fr();
          if (!o.shown || !o.el) continue; fN++; const z0 = o.el.querySelector('.wb-z').getBoundingClientRect(), fade = o.el.classList.contains('wide') ? z0.width * 0.09 : 0, z = { left: z0.left + fade, right: z0.right - fade, top: z0.top, bottom: z0.bottom };      /* (a wide one's ends have faded to nothing) */ for (const id of ['rp-events', 'rp-orders']) { const e = document.getElementById(id); if (!e || !e.checkVisibility()) continue; const q = e.getBoundingClientRect(), x = Math.min(q.right, z.right) - Math.max(q.left, z.left), y = Math.min(q.bottom, z.bottom) - Math.max(q.top, z.top); if (id === 'rp-events' && !tall.includes(Math.round(q.height))) tall.push(Math.round(q.height)); if (x > 2 && y > 1) out.push([id, o.st, Math.round(y)]); } }
        J.items = items; o.cut(); const k = {}; for (const [i, s, y] of out) { const q = k[i + ' ' + s] = k[i + ' ' + s] || [0, 0]; q[0]++; q[1] = Math.max(q[1], y); } return { k, tall, fN }; });
      console.log(`  ${w}x${h}: ${JSON.stringify(r.k)}, TO DO ${r.tall.join(', ')} tall, ${r.fN} frames`); C.ok(!Object.keys(r.k).length, `${w}x${h}: the words on a list while it grew ([frames, px]): ${JSON.stringify(r.k)}`); C.ok(r.tall.length > 1, `${w}x${h}: TO DO never grew: ${r.tall}`); }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
