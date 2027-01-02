// THE SKY (js/weather.js, js/skyroll.js; the owner, 2027-01-01): rolled at random as a game starts, the same all game, the host's for a whole room, and nobody picks it.
//   PART=skies   every sky in every place: no error, no shader built by changing it, the numbers are numbers, night's darker than day, rain only under an open sky, it never moves on by itself
//   PART=roll    plain Node: every sky turns up, never one of the last two, hostile names do no harm, the host's word is the one the game gets
//   PART=picker  nothing in the page, the room's options or the match options picks a sky or a time of day, and old saved ones do nothing
//   PART=room    two real games in a room: both under the host's sky from the first picture, a new game's a new one for both, and when the host goes the other carries on under it
// PLACES=pub,shop... SKY=night (just that one)  SHOTS=dir keeps a picture of each (SPOT=x,y,z,tx,ty,tz from there)
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker, ROOT } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { ev, openMenu, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
import { SKIES, SKY, rollSky, skyOf, pitchSky } from '../js/skyroll.js';
const MODES = { pub: 'roam0', shop: 'roam0', restaurant: 'roam0', garden: 'roam0', bedroom: 'roam0' }, PART = (process.env.PART || 'roll,picker,skies,room').split(','), on = (p) => PART.includes(p);
const PLACES = (process.env.PLACES ?? 'pub,shop,restaurant,garden,bedroom').split(',').filter(Boolean), SHOTS = process.env.SHOTS || '', NAMES = process.env.SKY ? process.env.SKY.split(',') : Object.keys(SKIES);
const till = (p, f, a, t = 20000) => p.waitForFunction(f, a, { timeout: t, polling: 100 }).then(() => true, () => false);

export default async function () {
  const C = checker('weather');
  if (on('roll')) {
    const keep = {}; globalThis.sessionStorage = { getItem: (k) => keep[k] ?? null, setItem: (k, v) => { keep[k] = v; } };
    const seen = {}, last = []; for (let i = 0; i < 3000; i++) { const n = rollSky(); seen[n] = (seen[n] || 0) + 1; C.ok(SKIES[n] && !last.includes(n), `rolled ${n} after ${last}`); last.unshift(n); last.length = Math.min(2, last.length); if (C.fails.length) break; }
    C.ok(Object.keys(SKIES).every(n => seen[n] > 60), `some skies hardly turn up: ${JSON.stringify(seen)}`); delete globalThis.sessionStorage;
    for (const x of ['golden', 'sunset', '__proto__', 'constructor', '', null, undefined, 7, {}, 'hail']) C.ok(SKIES[skyOf(x)] && skyOf(x) === 'sunny', `a host saying ${String(x)} gives ${skyOf(x)}`);
    const a = SKY.coming(); C.ok(a === SKY.coming() && SKY.take() === a && SKY.take() === null, 'the sky told to the room and the one the game gets are two'); SKY.hear('fog'); C.ok(SKY.word() === 'fog' && SKY.take() === 'fog', 'the host said fog'); SKY.hear('x<y'); C.ok(SKY.take() === 'sunny', 'a made up sky'); SKY.hear(undefined); C.ok(SKY.take() === null, 'a host that said nothing');
    C.ok(pitchSky('wetnight').rain && !pitchSky('wetnight').dusk && pitchSky('sunny').dusk && !pitchSky('sunny').rain, 'the cage\'s own version');
  }
  if (on('picker')) {      // (in the code itself: nothing that sets a sky but the roll, the room's word and the game's start)
    const read = (f) => fs.readFileSync(`${ROOT}/${f}`, 'utf8'), all = fs.readdirSync(`${ROOT}/js`, { recursive: true }).map(String).filter(f => f.endsWith('.js') && f !== 'updates.js' && f !== 'weather.js' && f !== 'skyroll.js');
    for (const f of all) { const s = read('js/' + f); C.ok(!/\.(setSky|setTime|setWeather)\(/.test(f.endsWith('salad/index.js') ? s.replace('w.skyName !== name) w.setSky(name)', '') : s), `js/${f} sets the sky`);      // (ROCKET LEAGUE's one line hands on the sky that was rolled, its own or the host's)
      C.ok(!/TIME OF DAY|data-a="sky"|'fvsky'|'fvrain'|row\('RAIN'/.test(s.replace(/\/\/.*$/gm, '')), `js/${f} has something to pick the sky with`); }
    C.ok(!/pause-wx|TIME OF DAY/.test(read('index.html')), 'index.html has the old page'); const main = read('js/main.js'); C.ok((main.match(/weather\.roll\(\)/g) || []).length === 1, 'main.js rolls in one place');
  }
  if (on('skies')) { const b = await launch(); try { for (const place of PLACES) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    try {
      await p.addInitScript(() => { try { localStorage.setItem('rs_wx', JSON.stringify({ w: 'snow', t: 'midnight' })); } catch (e) {} });      // (an old saved one)
      await startGame(p, { place, mode: MODES[place] }); await p.waitForFunction(() => window.__weather, null, { timeout: 60000 });
      const r0 = await p.evaluate((spot) => { RS.renderer.setAnimationLoop(null); const T = RS.THREE, st = RS.room.start, cam = window.__c = new T.PerspectiveCamera(70, 390 / 844, 0.05, 60); cam.position.set(st.x, 1.6, st.z); cam.rotation.set(0, st.yaw || 0, 0);
        if (spot) { cam.position.set(...spot.slice(0, 3)); cam.lookAt(...spot.slice(3)); } cam.updateMatrixWorld(); window.__weather.update(0.03, cam); RS.renderer.render(RS.scene, cam); return { sky: __weather.skyName, old: localStorage.getItem('rs_wx') }; }, process.env.SPOT ? process.env.SPOT.split(',').map(Number) : null);
      C.ok(SKIES[r0.sky] && r0.old === null, `${place}: began under ${r0.sky}, the old saved one ${r0.old}`); const R = {};
      await p.evaluate(() => { const W = __weather; W.puddlesIn(); for (let i = 0; i < 300; i++) W.update(1 / 30, __c); RS.renderer.render(RS.scene, __c); });      // (as the game does behind the score, when the next one's wet: puddles.test.mjs)
      for (const n of NAMES) { const r = R[n] = await p.evaluate((n) => { const W = __weather, was = RS.renderer.info.programs.length; W.setSky(n); const t0 = W.tod; for (let i = 0; i < 30; i++) W.update(0.2, __c); RS.renderer.render(RS.scene, __c);
          const U = W.U, bad = []; for (const k in U) for (const q of 'xyzw') if (!Number.isFinite(U[k][q])) bad.push(k + q); for (const k in W.params) if (!Number.isFinite(W.params[k])) bad.push(k);
          return { name: W.skyName, still: W.tod === t0, made: RS.renderer.info.programs.length - was, bad, out: U.wxOut.x + U.wxOut.y + U.wxOut.z, wet: U.wxOut.w, drops: W.parts.length ? W.parts[0].geometry.drawRange.count : -1, lamp: U.wxLamp.x }; }, n);
        if (SHOTS) { const url = await p.evaluate(() => { RS.renderer.render(RS.scene, __c); return RS.renderer.domElement.toDataURL('image/jpeg', 0.9); }); fs.writeFileSync(`${SHOTS}/${place}_${n}.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
        C.ok(r.name === n && r.still && !r.bad.length, `${place} ${n}: ${JSON.stringify(r)}`); C.ok(!r.made, `${place} ${n}: ${r.made} shaders built by the sky changing`); const wet = SKIES[n].type === 'rain' || SKIES[n].type === 'storm'; if (r.drops >= 0) C.ok(wet === r.drops > 0 && wet === r.wet > 0.5, `${place} ${n}: ${r.drops} drops, ${r.wet} wet`); }
      if (R.night && R.sunny) C.ok(R.night.out < R.sunny.out * 0.7 && R.night.lamp > 0.5 && R.sunny.lamp < 0.05, `${place}: night ${JSON.stringify(R.night)}, sunny ${JSON.stringify(R.sunny)}`);
      console.log(`  ${place}: ${NAMES.map(n => `${n} ${R[n].out.toFixed(2)}`).join(', ')}`); C.ok(!p.errors.length, `${place}: page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
    } finally { await p.context().close(); }
  } } finally { await b.close(); } }
  if (on('room')) { const host = await startRoomHost(), b = await launch(); try {
    const [H, G] = await Promise.all([0, 1].map(() => newPage(b, { width: 390, height: 844, mobile: true }))), sky = (p) => ev(p, () => __weather.skyName);
    for (const p of [H, G]) await p.addInitScript(() => { window.__skies = []; let w; Object.defineProperty(window, '__weather', { configurable: true, get: () => w, set: (v) => { w = v; const s = v.setSky, u = v.update; v.update = (...a) => { const n = v.skyName; if (a[0] > 0 && __skies[__skies.length - 1] !== n) __skies.push(n); return u(...a); }; } }); });
    await Promise.all([openMenu(H, host.url), openMenu(G, host.url)]); const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(G, code, 'BETH', 'chloe'); await readyUp(G); await sleep(500);
    await pickGame(H, 'bedroom', 'roam'); await Promise.all([tapIn(H), tapIn(G)]); await freeRun(H); await freeRun(G); await sleep(1500);
    const a = await sky(H), seen = await ev(G, () => __skies); C.ok(a === await sky(G) && SKIES[a], `the host's under ${a}, the other ${await sky(G)}`); C.ok(seen.length === 1, `the other one saw it change as it started: ${seen}`);
    await ev(H, () => window.__rc.begin(RS.director.fullMode)); await till(G, () => document.querySelector('.rc-ready'), null, 8000); await ev(G, () => document.querySelector('.rc-ready').click()); await sleep(400); await ev(H, () => { const b = document.querySelector('.rc-go'); if (b) b.click(); }); C.ok(await till(H, (a) => __weather.skyName !== a, a), 'a new game, the same sky'); const c = await sky(H); C.ok(await till(G, (c) => __weather.skyName === c, c), `a new game: ${c} for the host, ${await sky(G)} for the other`);
    await ev(G, () => { const n = ronnieMP.net; n.on.wx({ t: 'wx', s: 'night', f: 'nobody' }); }); C.ok(await sky(G) === c, 'somebody who isn\'t the host changed it');
    await H.context().close(); C.ok(await till(G, () => ronnieMP.net.host, null, 20000), 'nobody took over'); await sleep(1500); C.ok(await sky(G) === c, `the host went and the sky went from ${c} to ${await sky(G)}`); C.ok(!G.errors.length, 'page errors: ' + G.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); await host.stop?.(); host.close?.(); } }
  return C.fails;
}
