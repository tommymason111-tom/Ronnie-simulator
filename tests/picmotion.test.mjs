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
    // ---- the game-mode films (2026-12-03: "different camera angles and places in the map, more animations... proportioned
    // correctly"): every game's picture is 2+ shots over its loop; in every shot the people move; and everyone in a shot with
    // a scale (sc: pixels a metre at the ground line, shrinking to the horizon) is a person's height for where they stand
    const films = await p.evaluate(() => {
      const H = window.__howto, F = H.films(), out = {}, cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
      for (const [id, f] of Object.entries(F)) { let t0 = 0; out[id] = { n: f.shots.length, shots: [] };
        for (const s of f.shots) { const fr = [], seen = new Set(); let sc = null, giant = false;
          for (const dt of [0.6, 1.3, 2.1, 2.9]) { window.__figLog = []; window.__shot = null; H.drawArt(cv, 'mode', id, { t: t0 + Math.min(dt, s.d - 0.6), sel: true }); fr.push(window.__figLog); if (window.__shot) { seen.add(window.__shot.n); sc = window.__shot.sc; giant = window.__shot.giant; } }
          out[id].shots.push({ n: s.n, seen: [...seen], frames: fr, sc, giant }); t0 += s.d; }
        out[id].T = f.T; }
      window.__figLog = null; return out;
    });
    const ppmAt = (s, y) => (s.hz == null ? s.ppm : s.ppm * (y - s.hz) / (s.gy - s.hz));
    let shots = 0;
    for (const [id, f] of Object.entries(films)) {
      C.ok(f.n >= 2 && f.shots.every(s => s.seen.length === 1 && s.seen[0] === s.n), `${id}: not a film of 2+ shots (${f.shots.map(s => s.n + '=' + s.seen.join('/')).join(', ')})`);
      C.ok(f.T >= 8 && f.T <= 18, `${id}: its loop is ${f.T}s (8-18 s)`);
      for (const s of f.shots) { shots++;
        const fz = frozen(s.frames); C.ok(!fz.length, `${id} / ${s.n}: someone doesn't move: ${fz.slice(0, 2).join(' | ')}`);
        if (!s.sc) continue;
        for (const e of s.frames[0]) { const [k, v] = e.split(':'); if (k !== 'front' && k !== 'side') continue; const [, y, h] = v.split(',').map(Number), m = h / ppmAt(s.sc, y);
          if (s.giant && (m > 3 || y <= (s.sc.hz ?? -1e9) + 1)) continue;      // (the giant, or it on its way down out of the sky)
          C.ok(m > 0.9 && m < 2.2, `${id} / ${s.n}: someone ${m.toFixed(2)} m tall (${e.slice(0, 40)})`); } }
    }
    C.ok(Object.keys(films).length >= 11, 'films missing: ' + Object.keys(films).join(','));
    console.log(`  ${Object.keys(films).length} game films, ${shots} shots`);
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
