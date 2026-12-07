// NO CHANGING WEATHER (owner, 2026-12-07; js/weather.js): the only weather is a clear sky: sunny by day, dark and clear with the moon
// (and stars) out at night. No rain, snow, hail, wind, fog, storms, heat haze or cloud cover, in any place, from any seed, saved
// setting or address (?wx=storm). Also: no errors, the day cycle still runs, and the pause menu has no weather buttons.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const MODES = { pub: 'roam', shop: 'roam0', restaurant: 'roam0', garden: 'roam0', bedroom: 'roam0' };
const PLACES = (process.env.PLACES ?? 'pub,shop,restaurant,garden,bedroom').split(',').filter(Boolean);

export default async function () {
  const C = checker('weather'), b = await launch();
  try {
    for (const place of PLACES) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      try {
        await p.addInitScript(() => { try { localStorage.setItem('rs_wx', JSON.stringify({ w: 'storm', t: 'cycle' })); } catch (e) {} });      // (an old saved storm is ignored)
        await startGame(p, { place, mode: MODES[place], extra: '&wx=storm' });
        await p.waitForFunction(() => window.__weather, null, { timeout: 240000 }); await p.waitForTimeout(1000);
        const r = await p.evaluate(() => {
          RS.renderer.setAnimationLoop(null);
          const W = window.__weather, T = RS.THREE, cam = new T.PerspectiveCamera(70, 390 / 844, 0.05, 40), st = RS.room.start; cam.position.set(st.x, 1.6, st.z); cam.updateMatrixWorld();
          const out = { kinds: Object.keys(W.WEATHERS), bad: [], seen: new Set(), night: null, day: null, tod0: W.tod };
          const check = (tag) => { const P = W.params; for (const k of ['rain', 'snow', 'hail', 'wind', 'fog', 'bolt', 'heat', 'fine', 'dark']) if (P[k]) out.bad.push(tag + ' ' + k + '=' + P[k]); if (P.cloud > 0.05) out.bad.push(tag + ' cloud=' + P.cloud); if (W.type !== 'clear') out.bad.push(tag + ' type=' + W.type); out.seen.add(W.type); };
          check('start');
          for (const w of ['storm', 'rain', 'snow', 'fog', 'windy', 'heavy', 'hail', 'heatwave', 'overcast', 'cloudy', 'drizzle', 'auto', 'x']) { W.setWeather(w); W.set(w, null); }
          // many seeds: the auto roll, every time of day, the day cycle running for several simulated days
          for (let i = 0; i < 60; i++) { Math.random = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(i + 1); W.set(['storm', 'rain', 'auto'][i % 3], (i * 0.137) % 1); W.state.autoT = 0; for (let k = 0; k < 4; k++) W.update(0.5, cam); check('seed' + i); }
          W.setTime('cycle'); const t0 = W.tod; let moved = 0; for (let i = 0; i < 400; i++) { W.update(10, cam); if (i % 20 === 0) check('cycle' + i); } moved = Math.abs(W.tod - t0);
          out.cycle = moved;
          W.set('clear', 0.0); for (let i = 0; i < 20; i++) W.update(0.2, cam); check('midnight'); out.night = W.U.wxOut ? W.U.wxOut.x : null;
          W.set('clear', 0.5); for (let i = 0; i < 20; i++) W.update(0.2, cam); check('noon'); out.day = W.U.wxOut ? W.U.wxOut.x : null;
          out.seen = [...out.seen]; out.parts = (W.parts || []).map(m => m.geometry.drawRange.count);
          out.buttons = document.querySelectorAll('#wx-w button').length;
          return out;
        });
        C.ok(r.kinds.length === 1 && r.kinds[0] === 'clear', `${place}: weathers on offer: ${r.kinds}`);
        C.ok(!r.bad.length, `${place}: not clear: ${r.bad.slice(0, 5).join(', ')}`);
        C.ok(r.seen.length === 1 && r.seen[0] === 'clear', `${place}: weather seen: ${r.seen}`);
        C.ok(r.parts.every(n => n === 0), `${place}: rain / splashes / leaves drawn: ${r.parts}`);
        if (r.night != null && r.day != null) C.ok(r.night < r.day, `${place}: night (${r.night}) isn't darker than day (${r.day})`);
        console.log(`  ${place}: always ${r.seen}, light out night ${r.night}, day ${r.day}, ${r.buttons} weather buttons`);
        C.ok(!p.errors.length, `${place}: page errors: ` + [...new Set(p.errors)].slice(0, 4).join(' | '));
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
