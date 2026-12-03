// EVERYBODY IN THE PICTURES MOVES, AND IS THE RIGHT SIZE (js/howto.js pictures, js/loadart.js loading scenes; the owner,
// 2026-12-03: "some things are moving and some aren't", "the plane bigger than a person"). Every person drawn in a map or
// game-mode picture changes pose over time (howto.js logs each figure it draws to window.__figLog); on the loading screen
// the still background holds nobody (they'd be frozen there) and everyone in the moving layer moves; the walkers, the car
// and the plane are animated; the car going by is a real car's length next to the people and the plane is bigger than them.
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('picmotion'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 0 });
    await p.waitForFunction(() => window.__howto && window.__lsShow && window.LoadArt, null, { timeout: 120000 });
    const frozen = (frames) => { const n = Math.min(...frames.map(f => f.length)), out = []; for (let i = 0; i < n; i++) if (frames.every(f => f[i] === frames[0][i])) out.push(frames[0][i]); return out; };
    // ---- the picker's pictures (game modes as when picked: they only move then)
    const pics = await p.evaluate(() => {
      const H = window.__howto, out = {}, cv = document.createElement('canvas'); cv.width = 320; cv.height = 200;
      for (const [kind, id] of [...LoadArt.places.map(i => ['place', i]), ...H.MODE_IDS.map(i => ['mode', i])]) { const frames = [];
        for (const t of [1, 1.37, 2.11, 3.3, 5.05, 7.7]) { window.__figLog = []; H.drawArt(cv, kind, id, { t, sel: true }); frames.push(window.__figLog); }
        out[kind + '/' + id] = frames; }
      window.__figLog = null; return out;
    });
    let people = 0;
    for (const [k, frames] of Object.entries(pics)) { const f = frozen(frames); people += frames[0].length; C.ok(!f.length, `${k}: someone in the picture doesn't move: ${f.slice(0, 2).join(' | ')}`); }
    C.ok(pics['place/garden'][0].length >= 2 && pics['place/shop'][0].length >= 3 && pics['place/restaurant'].some(f => f.length >= 2), 'Lewis and Ian / Aidan O and Ollie / Ronnie and Chloe missing from their places');
    console.log(`  ${Object.keys(pics).length} pictures, ${people} people, all moving`);
    // ---- the loading scenes
    for (const place of ['pub', 'garden', 'shop', 'restaurant', 'bedroom']) {
      const r = await p.evaluate(async (place) => {
        window.__lsShow(place, 'roam'); window.__ls('place');
        const c = document.createElement('canvas'); c.width = 320; c.height = 200; window.__figLog = []; window.__howto.drawArt(c, 'place', place, { t: 0, still: true }); const still = window.__figLog.slice();
        const frames = []; for (let i = 0; i < 5; i++) { await new Promise(r => setTimeout(r, 230)); window.__figLog = []; LoadArt._frame(); frames.push(window.__figLog); }
        window.__figLog = null; const $ = (s) => document.querySelector('#loadscreen ' + s), anim = (s) => { const e = $(s); return !!e && getComputedStyle(e).animationName !== 'none'; };
        const ron = $('.lsron'), shown = ron && ron.style.display !== 'none', car = document.getElementById('ls-car'), pl = $('.lsplane'), r = $('.lsron .fig.r');
        return { still, frames, shown, walk: shown ? anim('.lsron') && anim('.lsron .fig canvas') : true, carShown: $('.lscar').style.display !== 'none', carAnim: anim('.lscar'), plShown: pl.style.display !== 'none', plAnim: anim('.lsplane'),
          carW: parseFloat(car.style.width), ronH: r ? parseFloat(r.style.height) : 0, plLen: +pl.dataset.len };
      }, place);
      C.ok(!r.still.length, `${place} loading: people drawn into the still background (frozen): ${r.still.slice(0, 2).join(' | ')}`);
      const f = frozen(r.frames); C.ok(!f.length, `${place} loading: someone doesn't move: ${f.slice(0, 2).join(' | ')}`);
      C.ok(r.walk, `${place} loading: the walkers aren't walking`);
      if (r.carShown) { C.ok(r.carAnim, `${place} loading: the car isn't moving`); if (r.shown) C.ok(r.carW > r.ronH * 2.2, `${place} loading: the car (${r.carW}px) is too short next to Ronnie (${r.ronH}px)`); }
      if (r.plShown) { C.ok(r.plAnim, `${place} loading: the plane isn't flying`); if (r.shown) C.ok(r.plLen > r.ronH * 2, `${place} loading: the plane (${r.plLen}px) isn't bigger than a person (${r.ronH}px)`); }
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
