// EVERYBODY IN THE PICTURES MOVES, AND IS THE RIGHT SIZE (js/howto.js pictures, js/loadart.js loading scenes; the owner,
// 2026-12-03: "some things are moving and some aren't", "the plane bigger than a person"). Every person drawn in a map or
// game-mode picture changes pose over time (howto.js logs each figure it draws to window.__figLog); on the loading screen
// the still background holds nobody (they'd be frozen there) and everyone in the moving layer moves; the walkers, the car
// and the plane are animated; the car going by is a real car's length next to the people; no plane (2026-12-03).
import { launch, newPage, checker, ROOT } from './lib/game.mjs';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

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
    console.log(`  ${Object.keys(pics).length} pictures, ${people} people, all moving`);
    // ---- the four places' cards are baked from the loading scenes (tools/loadcast/bake_cards.mjs, assets/ink/cards): the picked one's people still move
    const still = await p.evaluate(async () => { const out = []; for (const id of ['pub', 'garden', 'shop', 'restaurant']) for (const [k, w, h] of [['w', 754, 472], ['t', 644, 562], ['x', 644, 258]]) { const c = document.createElement('canvas'), seen = new Set(); c.width = w; c.height = h;
      for (let i = 0; i < 100 && seen.size < 3; i++) { window.__howto.drawArt(c, 'place', id, { t: i * 0.23, sel: true }); if ((c.__card || '').includes(id + '_' + k)) seen.add(c.__card); await new Promise(r => setTimeout(r, 30)); } if (seen.size < 3) out.push(id + '_' + k); } return out; });
    C.ok(!still.length, `nobody moves on these map cards: ${still}`);
    // ---- the comic-ink squad (js/inkfolk.js, and the loading scenes' own cast on the places' cards): La Grande Portion is Ronnie and Chloe, Lewis's is Lewis and Ian, everyone
    // else in a picture is cast from the squad, nobody twice in one picture
    const cast = await p.evaluate(() => { const H = window.__howto, cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; const out = {};
      for (const [kind, id] of [['mode', 'everyone']]) { window.__inkLog = []; H.drawArt(cv, kind, id, { t: 4, sel: true }); out[id] = window.__inkLog.slice(); }
      window.__inkLog = null; return { out, all: InkFolk.ALL }; });
    const box = {}; box.window = box.self = box; vm.createContext(box); for (const n of ['pub', 'garden', 'shop', 'restaurant']) for (const x of n === 'pub' ? ['build', 'inkstreet', 'street', 'cast', 'lewiscar', 'dogs', n] : [n]) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/loadscene', x + '.js'), 'utf8'), box);
    for (const n of ['pub', 'garden', 'shop', 'restaurant']) cast.out[n] = [...box.PLACES[n].cast(n === 'restaurant' ? 'dusk' : 'day')].map(w => w.split('_')[0]);
    const set = (a) => [...new Set(a)].sort().join('+');
    C.ok(set(cast.out.restaurant) === 'chloe+ronnie', `La Grande Portion should show Ronnie and Chloe: ${set(cast.out.restaurant)}`);
    C.ok(set(cast.out.garden) === 'ian+lewis', `Lewis's should show Lewis and Ian: ${set(cast.out.garden)}`);
    C.ok(set(cast.out.shop) === 'aidan+oliver', `Lidl should show Aidan O and Ollie: ${set(cast.out.shop)}`);
    C.ok(cast.all.length === 16 && cast.out.pub.length >= 3 && cast.out.pub.every(w => cast.all.includes(w)) && new Set(cast.out.everyone).size === cast.out.everyone.length, `the squad cast elsewhere: ${JSON.stringify(cast.out)}`);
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
    // ---- the loading scenes (2026-12-04: "the only thing moving is a car at the front, the rest is just an image"; "people
    // the same size", like Ronnie and Chloe at La Grande Portion). Everything that moves is on the compositor (a canvas drawn
    // once, moved by Web Animations), so it keeps going while the level is built: lots of it, all over the picture
    for (const place of ['bedroom']) {
      const r = await p.evaluate(async (place) => {
        window.__lsShow(place, 'roam'); window.__ls('place');
        await new Promise(r => setTimeout(r, 200)); for (let i = 0; i < 40 && InkFolk.pending(); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 150));
        const c = document.createElement('canvas'); c.width = 320; c.height = 200; window.__figLog = []; window.__howto.drawArt(c, 'place', place, { t: 0, still: true }); const still = window.__figLog.slice();
        const frames = []; for (let i = 0; i < 5; i++) { await new Promise(r => setTimeout(r, 230)); window.__figLog = []; LoadArt._frame(); frames.push(window.__figLog); }
        window.__figLog = null; const $ = (s) => document.querySelector('#loadscreen ' + s), $$ = (s) => [...document.querySelectorAll('#loadscreen ' + s)];
        const moving = (e) => e.getAnimations({ subtree: true }).some(a => a.playState === 'running');
        const casts = []; for (let sd = 1; sd <= 30; sd++) { InkFolk.reseed(sd); LoadArt.start(document.getElementById('ls-art'), place, 'roam');      // (cast again and again: a duplicate is luck of the draw)
          window.__inkLog = []; LoadArt._frame(); casts.push({ sd, pic: window.__inkLog.slice(), walkers: (LoadArt.walkers || []).slice() }); }
        window.__inkLog = null; InkFolk.reseed(1); LoadArt.start(document.getElementById('ls-art'), place, 'roam'); await new Promise(r => setTimeout(r, 300));
        const cam = ['.lsart', '.lsfar', '.lsfore'].filter(s => $(s) && moving($(s))), art0 = $('.lsart').getBoundingClientRect(), up = +($('.lsart').dataset.up || 0), art = { left: art0.left, right: art0.right, width: art0.width, top: art0.top + up, height: art0.height - up };      // (the picture itself, not the room above it for the roofs)
        // (what moves, and where: the middles of everything animated, in the picture's quarters across and halves down; a
        // sheet of someone's frames by the frame showing, not the whole sheet, most of it hidden)
        const acts = $$('.lsact .lsa').filter(moving), cells = new Set();
        for (const e of acts) { const q = (e.classList.contains('shf') && e.closest('.sh') || e).getBoundingClientRect(), x = (q.left + q.width / 2 - art.left) / art.width, y = (q.top + q.height / 2 - art.top) / art.height; if (x > -0.05 && x < 1.05 && y > -0.6 && y < 1.6) cells.add(Math.min(3, Math.max(0, Math.floor(x * 4))) + (y < 0.55 ? 'u' : 'd')); }
        const people = $$('.lsact .who'), cars = $$('.lsact .car');
        return { still, frames, casts, cam, artIn: art.left >= -1 && art.right <= innerWidth + 1, artH: art.height, n: acts.length, cells: [...cells], people: (LoadArt.people || []).map(q => q.h), who: people.length,
          peopleMove: people.every(moving), cars: cars.map(e => ({ w: e.getBoundingClientRect().width, moving: moving(e) })) };
      }, place);
      C.ok(!r.still.length, `${place} loading: people drawn into the still background (frozen): ${r.still.slice(0, 2).join(' | ')}`);
      const f = frozen(r.frames); C.ok(!f.length, `${place} loading: someone doesn't move: ${f.slice(0, 2).join(' | ')}`);
      C.ok(r.who >= 1 && r.peopleMove, `${place} loading: nobody in the scene, or someone in it isn't moving (${r.who} people)`);
      C.ok(r.n >= 8 && r.cells.length >= 6, `${place} loading: not enough moving across the picture: ${r.n} moving things, in ${r.cells.length} of 8 parts of it (${r.cells.join(' ')})`);
      // (everyone the same size: Ronnie at La Grande Portion is about half the picture's height; real heights, a little spread)
      const hmin = Math.min(...r.people), hmax = Math.max(...r.people);
      C.ok(r.people.length && hmax / hmin < 1.2 && hmin > r.artH * 0.4 && hmax < r.artH * 0.6, `${place} loading: people of different sizes, or not La Grande Portion's size: ${r.people.map(Math.round).join(', ')}px in a ${Math.round(r.artH)}px picture`);
      for (const c of r.cars) { C.ok(c.moving, `${place} loading: a car isn't moving`); C.ok(c.w > hmax * 2.2, `${place} loading: a car (${Math.round(c.w)}px) is too short next to the people (${Math.round(hmax)}px)`); }
      // (2026-12-03: "two of the same person": each person once in a scene; and the camera stays still, the whole building in view)
      const twice = r.casts.map(c => { const all = [...c.pic, ...c.walkers]; return { ...c, dup: all.filter((w, i) => all.indexOf(w) !== i) }; }).filter(c => c.dup.length);
      C.ok(!twice.length, `${place} loading: the same person twice in the scene (${twice.length} casts of 30): ` + twice.slice(0, 2).map(c => `seed ${c.sd}: ${c.dup.join(',')} (picture ${c.pic.join('+')}, in the scene ${c.walkers.join('+')})`).join('; '));
      C.ok(!r.cam.length && r.artIn, `${place} loading: the camera moves (${r.cam.join(', ')}) or the building is cut off at the sides`);
      console.log(`  ${place}: ${r.n} moving things over ${r.cells.length}/8 of the picture, ${r.people.length} people ${Math.round(hmin)}-${Math.round(hmax)}px, ${r.cars.length} cars`);
    }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
