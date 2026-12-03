// EVERYBODY IN THE PICTURES MOVES, AND IS THE RIGHT SIZE (js/howto.js pictures, js/loadart.js loading scenes; the owner,
// 2026-12-03: "some things are moving and some aren't", "the plane bigger than a person"). Every person drawn in a map or
// game-mode picture changes pose over time (howto.js logs each figure it draws to window.__figLog); on the loading screen
// the still background holds nobody (they'd be frozen there) and everyone in the moving layer moves; the walkers, the car
// and the plane are animated; the car going by is a real car's length next to the people; no plane (2026-12-03).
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
    // ---- the comic-ink squad (js/inkfolk.js): La Grande Portion is Ronnie and Chloe, Lewis's is Lewis and Ian, everyone
    // else in a picture is cast from the squad, nobody twice in one picture
    const cast = await p.evaluate(() => { const H = window.__howto, cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; const out = {};
      for (const [kind, id] of [['place', 'restaurant'], ['place', 'garden'], ['place', 'pub'], ['mode', 'everyone']]) { window.__inkLog = []; H.drawArt(cv, kind, id, { t: 4, sel: true }); out[id] = window.__inkLog.slice(); }
      window.__inkLog = null; return { out, all: InkFolk.ALL }; });
    const set = (a) => [...new Set(a)].sort().join('+');
    C.ok(set(cast.out.restaurant) === 'chloe+ronnie', `La Grande Portion should show Ronnie and Chloe: ${set(cast.out.restaurant)}`);
    C.ok(set(cast.out.garden) === 'ian+lewis', `Lewis's should show Lewis and Ian: ${set(cast.out.garden)}`);
    C.ok(cast.all.length === 15 && cast.out.pub.length >= 3 && cast.out.pub.every(w => cast.all.includes(w)) && new Set(cast.out.everyone).size === cast.out.everyone.length, `the squad cast elsewhere: ${JSON.stringify(cast.out)}`);
    // ---- the game-mode pictures (2026-12-03: "I don't need the multiple-angle animations... just use the original angles but
    // more detailed"): ONE scene a game, no cuts: its still backdrop is the same all the way through its loop; people move
    // in it; and everyone in it is a person's height for where they stand (sc: pixels a metre at the ground line,
    // shrinking to the horizon)
    const scenes = await p.evaluate(() => {
      const H = window.__howto, out = {}, cv = document.createElement('canvas'); cv.width = 320; cv.height = 240;
      for (const id of H.MODE_IDS) { const fr = [], keys = new Set(); let sc = null, giant = false;
        for (let t = 0; t <= 24; t += 0.7) { window.__figLog = []; window.__shot = null; H.drawArt(cv, 'mode', id, { t, sel: true }); fr.push(window.__figLog); keys.add(window.__shot ? window.__shot.bg : 'none'); if (window.__shot) { sc = window.__shot.sc; giant = window.__shot.giant; } }
        out[id] = { frames: fr, keys: [...keys], sc, giant, films: typeof H.films === 'function' }; }
      window.__figLog = null; return out;
    });
    const ppmAt = (s, y) => (s.hz == null ? s.ppm : s.ppm * (y - s.hz) / (s.gy - s.hz));
    for (const [id, s] of Object.entries(scenes)) {
      C.ok(s.keys.length === 1 && s.keys[0] !== 'none', `${id}: the picture cuts between backdrops (${s.keys.join(', ')})`);
      C.ok(!s.films, `${id}: the mini-films are back`);
      const fz = frozen(s.frames.slice(0, 8)); C.ok(!fz.length, `${id}: someone doesn't move: ${fz.slice(0, 2).join(' | ')}`);
      C.ok(!!s.sc, `${id}: no scale (sc) for its people`); if (!s.sc) continue;
      for (const e of s.frames[0]) { const [k, v] = e.split(':'); if (k !== 'front' && k !== 'side') continue; const [, y, h] = v.split(',').map(Number), m = h / ppmAt(s.sc, y);
        if (s.giant && m > 3) continue;      // (the giant)
        C.ok(m > 0.9 && m < 2.2, `${id}: someone ${m.toFixed(2)} m tall (${e.slice(0, 40)})`); }
    }
    C.ok(Object.keys(scenes).length >= 11 && scenes.date, 'game pictures missing: ' + Object.keys(scenes).join(','));
    console.log(`  ${Object.keys(scenes).length} game pictures, one scene each`);
    // ---- the loading scenes
    for (const place of ['pub', 'garden', 'shop', 'restaurant', 'bedroom']) {
      const r = await p.evaluate(async (place) => {
        window.__lsShow(place, 'roam'); window.__ls('place');
        const c = document.createElement('canvas'); c.width = 320; c.height = 200; window.__figLog = []; window.__howto.drawArt(c, 'place', place, { t: 0, still: true }); const still = window.__figLog.slice();
        const frames = []; for (let i = 0; i < 5; i++) { await new Promise(r => setTimeout(r, 230)); window.__figLog = []; LoadArt._frame(); frames.push(window.__figLog); }
        window.__figLog = null; const $ = (s) => document.querySelector('#loadscreen ' + s), anim = (s) => { const e = $(s); return !!e && getComputedStyle(e).animationName !== 'none'; };
        const casts = []; for (let sd = 1; sd <= 30; sd++) { InkFolk.reseed(sd); window.dispatchEvent(new Event('inkfolk'));      // (cast again and again: a duplicate is luck of the draw)
          window.__inkLog = []; LoadArt._frame(); casts.push({ sd, pic: window.__inkLog.slice(), walkers: $('.lsron').style.display !== 'none' || LoadArt.walkers ? (LoadArt.walkers || []).slice() : [] }); }
        window.__inkLog = null; InkFolk.reseed(1); window.dispatchEvent(new Event('inkfolk'));
        const cam = ['.lsart', '.lsfar', '.lsfore'].filter(anim), art = $('.lsart').getBoundingClientRect();
        const ron = $('.lsron'), shown = ron && ron.style.display !== 'none', car = document.getElementById('ls-car'), pl = $('.lsplane'), r = $('.lsron .fig.r');
        return { still, frames, shown, walk: shown ? anim('.lsron') && anim('.lsron .fig canvas') : true, carShown: $('.lscar').style.display !== 'none', carAnim: anim('.lscar'), plShown: pl.style.display !== 'none', plAnim: anim('.lsplane'),
          casts, cam, artIn: art.left >= -1 && art.right <= innerWidth + 1, carW: parseFloat(car.style.width), ronH: r ? parseFloat(r.style.height) : 0, plLen: +pl.dataset.len };
      }, place);
      C.ok(!r.still.length, `${place} loading: people drawn into the still background (frozen): ${r.still.slice(0, 2).join(' | ')}`);
      const f = frozen(r.frames); C.ok(!f.length, `${place} loading: someone doesn't move: ${f.slice(0, 2).join(' | ')}`);
      C.ok(r.walk, `${place} loading: the walkers aren't walking`);
      if (r.carShown) { C.ok(r.carAnim, `${place} loading: the car isn't moving`); if (r.shown) C.ok(r.carW > r.ronH * 1.9, `${place} loading: the car (${r.carW}px) is too short next to Ronnie (${r.ronH}px)`); }
      // (2026-12-03: "two of the same person": each person once in a scene, the picture's people and the walkers together;
      // and the camera stays still, the whole building in view: only the people and things in it move)
      const twice = r.casts.map(c => { const all = [...c.pic, ...(r.shown ? c.walkers : [])]; return { ...c, dup: all.filter((w, i) => all.indexOf(w) !== i) }; }).filter(c => c.dup.length);
      C.ok(!twice.length, `${place} loading: the same person twice in the scene (${twice.length} casts of 30): ` + twice.slice(0, 2).map(c => `seed ${c.sd}: ${c.dup.join(',')} (picture ${c.pic.join('+')}, walking past ${c.walkers.join('+')})`).join('; '));
      C.ok(!r.cam.length && r.artIn, `${place} loading: the camera moves (${r.cam.join(', ')}) or the building is cut off at the sides`);
      C.ok(!r.plShown, `${place} loading: the plane is back (the owner, 2026-12-03: no planes, the scene is the building)`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
