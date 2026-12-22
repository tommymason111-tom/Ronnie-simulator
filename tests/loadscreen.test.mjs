// THE LOADING SCREEN'S PICTURE AND PINT (js/loadart.js; the four drawn places' pictures: loadink.test.mjs): the bedroom draws (not blank), every mode's touch draws without errors; in a real load the pint only ever goes up, isn't full until GO and is
// full at GO; in the headset it's on a panel in front of you; and a load with the picture isn't slower than one without it (RUNS= loads each way, LT_SLACK= allowed).
import { readFileSync } from 'fs';
import { launch, newPage, checker } from './lib/game.mjs';

const RUNS = +(process.env.RUNS || 2), SLACK = +(process.env.LT_SLACK || 0.35)      // (a 25-30s software-drawn load swings 10-20% either way, and the first of the pair also pays the cold caches: seen 8% 'slower' for no reason, and the same on older code);
export default async function () {
  const C = checker('loadscreen'), b = await launch();
  try {
    // ---- each place's picture, on an upright phone (just the screen: no game behind it)
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => window.__lsShow && window.LoadArt, null, { timeout: 120000 });
    const art = await p.evaluate(async () => {
      const out = {}, cv = document.getElementById('ls-art');
      for (const place of LoadArt.places.filter(q => !LoadInk.places.includes(q))) for (const mode of ['roam', 'everyone', 'snd', 'prophunt', 'boss', 'imposter', 'date', 'sweep', 'bulkoff', 'runpub']) {
        window.__lsShow(place, mode); window.__ls('place'); await new Promise(r => setTimeout(r, 60));
        const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let sum = 0, sq = 0, hash = 0, n = 0;
        for (let i = 0; i < d.length; i += 4 * 97) { const v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; sum += v; sq += v * v; n++; hash = (hash * 31 + (d[i] >> 4) * 256 + (d[i + 2] >> 4)) | 0; }
        const mean = sum / n; out[place + '/' + mode] = { sd: Math.sqrt(sq / n - mean * mean), hash, w: cv.width };
      }
      return out;
    });
    const roam = Object.entries(art).filter(([k]) => k.endsWith('/roam'));
    for (const [k, a] of Object.entries(art)) C.ok(a.sd > 12 && a.w > 100, `${k}: the loading picture is blank (${JSON.stringify(a)})`);
    C.ok(new Set(roam.map(([, a]) => a.hash)).size === roam.length, 'two places draw the same loading picture');
    C.ok(!/bomb/i.test(readFileSync(new URL('../js/loadart.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')), 'the loading picture draws a bomb (the owner does not want one on any loading screen)');
    console.log(`  ${roam.length} places, ${Object.keys(art).length} place/mode pictures drawn`);
    // (2026-12-04, the owner: "a random burger flying across the screen, remove this": THE WHOLE SQUAD's picture is the place's own)
    const same = await p.evaluate(async () => { const cv = document.getElementById('ls-art'), px = () => { LoadArt._frame(); return Array.from(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.filter((_, i) => i % 52 === 0)).join(); };
      window.__lsShow('bedroom', 'roam'); const a = px(); window.__lsShow('bedroom', 'everyone'); const b = px(); return a === b; });
    C.ok(same, 'THE WHOLE SQUAD draws something over the bedroom on the loading screen (the flying burger is back?)');
    C.ok(!p.errors.length, 'page errors (pictures): ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    await p.context().close();

    // ---- the headset: PLAY from the VR menu hands over to the game, and the picture is on a panel in front of you
    { const v = await newPage(b, { xr: true });
      await v.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
      await v.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
      await v.waitForFunction(() => window.ronnieHero && window.ronnieHero.ready && window.LoadArt, null, { timeout: 120000 });
      await v.evaluate(() => window.ronnieHero.enterVR()); await v.waitForFunction(() => window.ronnieHero.inVR, null, { timeout: 30000 });
      const r = await v.evaluate(async () => { const h = window.ronnieHero; h.handOff(); window.__lsShow('pub', 'snd'); h.stop();
        const cv = document.getElementById('ls-art'), m = h._debug.world.parent.children.find(o => o.material && o.material.map && o.material.map.image === cv);
        const v0 = m && m.material.map.version; await new Promise(r => setTimeout(r, 2000)); return { panel: !!m && m.visible, updates: m ? m.material.map.version - v0 : 0 }; });
      C.ok(r.panel && r.updates > 0, `VR: no loading picture panel in the headset, or it isn't redrawn: ${JSON.stringify(r)}`);
      C.ok(!v.errors.length, 'page errors (VR): ' + [...new Set(v.errors)].slice(0, 3).join(' | '));
      await v.context().close(); }

    // ---- real loads of the pub: the pint, and the time to GO with and without the picture
    const times = { art: [], none: [] };
    for (let run = 0; run < RUNS; run++) for (const way of run % 2 ? ['none', 'art'] : ['art', 'none']) {
      const q = await newPage(b, { width: 390, height: 844, mobile: true });
      if (way === 'none') await q.route(/js\/loadart\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
      await q.addInitScript(() => { window.__bar = []; const iv = setInterval(() => { const ls = document.getElementById('loadscreen'); if (!ls || !ls.dataset.step) return;
        const v = window.LoadArt ? LoadArt.bar.now() : 0; __bar.push([ls.dataset.step, v]); if (ls.dataset.step === 'go') { window.__goAt = performance.now(); clearInterval(iv); } }, 4); });
      await q.goto('http://game.local/index.html?go=1&place=pub&mode=everyone', { waitUntil: 'commit', timeout: 0 });
      await q.waitForFunction(() => window.__goAt, null, { timeout: 240000, polling: 200 });
      const r = await q.evaluate(() => ({ at: window.__goAt, bar: window.__bar }));
      times[way].push(r.at);
      if (way === 'art') {
        let back = 0, prev = 0; for (const [, v] of r.bar) { if (v < prev - 0.002) back = Math.max(back, prev - v); prev = Math.max(prev, v); }
        const before = r.bar.filter(([s]) => s !== 'go'), atGo = r.bar.find(([s]) => s === 'go');
        C.ok(!back, `the pint went backwards (by ${back.toFixed(3)})`);
        C.ok(before.length > 5 && before.every(([, v]) => v < 0.999), `the pint was full before the game was ready (${before.length} samples, max ${Math.max(...before.map(x => x[1])).toFixed(3)})`);
        C.ok(atGo && atGo[1] > 0.999, `the pint wasn't full at GO: ${atGo && atGo[1]}`);
        console.log(`  the pint: ${r.bar.length} samples, steps ${[...new Set(r.bar.map(x => x[0]))].join(' > ')}, ${before.map(x => x[1].toFixed(2)).filter((v, i, a) => v !== a[i - 1]).join(' ')}`);
        C.ok(before.some(([, v]) => v > 0.05), 'the pint never moved during the load');      // (it creeps 0.02 > 0.09 over the long middle and jumps to full at GO: 0.1 was within a hair of its normal top, so a slow machine 'never moved' it)
      }
      C.ok(!q.errors.length, `page errors (load, ${way}): ` + [...new Set(q.errors)].slice(0, 3).join(' | '));
      await q.context().close();
    }
    const med = (a) => a.reduce((x, y) => x + y) / a.length;      // (the mean)
    console.log(`  pub to GO: with the picture ${times.art.map(Math.round).join(', ')}ms, without ${times.none.map(Math.round).join(', ')}ms`);
    C.ok(med(times.art) <= med(times.none) * (1 + SLACK), `loading is slower with the picture: ${Math.round(med(times.art))}ms vs ${Math.round(med(times.none))}ms`);
  } finally { await b.close(); }
  return C.fails;
}
