// THE HOME SCREEN'S EXTRAS (js/homefun.js), on an upright phone (390x844):
//   - a bite buzzes the phone; no growth bar, belly, cracks or shatter
//   - left alone he falls asleep (eyes shut, zzz) and a tap wakes him; a tap on him knocks him back
//   - the golden rare food turns up now and then (but only now and then)
//   - shaking the phone (or R) makes the food rain harder
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('homefun'), b = await launch(), n = 'home extras';
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !document.getElementById('boot') && window.ronnieHero && window.__homeRonnie && window.homeFun, null, { timeout: 60000 }).catch(() => {});
    await sleep(1500);
    const ev = (f, a) => p.evaluate(f, a);
    await ev(() => { window.homeFun.sleepAfter = 1e9; document.getElementById('rain').style.display = 'none'; });
    const tg = await ev(() => { const q = document.querySelector('.tagline').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    await p.touchscreen.tap(tg[0], tg[1]); await sleep(500);

    // a bite buzzes the phone, and there is no growth bar, belly or cracks any more
    await ev(() => { window.__buzz = []; navigator.vibrate = (x) => { window.__buzz.push(x); return true; }; window.homeFun.buzzes.length = 0; });
    await ev(() => window.menuFed('burger')); await sleep(300);
    C.ok(await ev(() => window.__buzz.length > 0), `${n}: eating didn't buzz the phone`);
    await ev(() => window.menuFed('rare')); await sleep(500);
    C.ok(await ev(() => !document.getElementById('grow') && !document.getElementById('cracks') && !document.getElementById('shatter') && window.homeFun.growth === undefined && window.ronnieHero.belly === undefined), `${n}: the growth bar, cracks, shatter or belly are still there`);

    // a tap knocks him back, from where he was hit
    await ev(() => { window.__kmax = 0; const f = () => { window.__kmax = Math.max(window.__kmax, window.ronnieHero._debug.knock); requestAnimationFrame(f); }; f(); });
    const m = await ev(() => window.ronnieHero.mouthScreen());
    await p.touchscreen.tap(m.x + 70, m.y - 100); await sleep(500);
    C.ok(await ev(() => window.__kmax) > 0.008, `${n}: a tap didn't knock him back (${await ev(() => window.__kmax)})`);
    await p.waitForFunction(() => window.ronnieHero._debug.knock < 0.004, null, { timeout: 6000 }).catch(() => {});
    C.ok(await ev(() => window.ronnieHero._debug.knock) < 0.01, `${n}: he didn't settle back after the knock`);

    // sleep, then a tap wakes him
    await ev(() => { window.homeFun.sleepAfter = 100; window.homeFun.act = performance.now() - 1000; });
    await p.waitForFunction(() => window.homeFun.asleep && window.ronnieHero._debug.sleepK > 0.9, null, { timeout: 12000 }).catch(() => {});
    C.ok(await ev(() => window.homeFun.asleep && window.__homeRonnie.asleep && window.ronnieHero._debug.sleepK > 0.9), `${n}: he didn't fall asleep when left alone`);
    await p.waitForFunction(() => document.querySelector('.zzz'), null, { timeout: 4000 }).catch(() => {});
    C.ok(await ev(() => !!document.querySelector('.zzz')), `${n}: no zzz while he sleeps`);
    C.ok(await ev(() => !document.querySelector('#feed-hint') && !window.__homeRonnie.log.some(l => l.key === 'home.hangry' && l.t > performance.now() - 2000)), `${n}: the hint or a hangry line came up while he slept`);
    await ev(() => { window.homeFun.sleepAfter = 1e9; });
    await p.touchscreen.tap(m.x, m.y - 80); await sleep(300);
    C.ok(await ev(() => !window.homeFun.asleep && !window.__homeRonnie.asleep), `${n}: a tap didn't wake him`);
    await p.waitForFunction(() => window.ronnieHero._debug.sleepK < 0.1, null, { timeout: 6000 }).catch(() => {});
    C.ok(await ev(() => window.ronnieHero._debug.sleepK) < 0.1, `${n}: his eyes didn't open`);
    C.ok(await ev(() => !document.querySelector('.zzz')), `${n}: zzz left after he woke`);

    // the rare food: now and then, not often; and you can feed it
    const types = await ev(() => window.ronnieHero._debug.nextTypes(600));
    const rare = types.filter(t => t === 'rare').length;
    C.ok(rare >= 10 && rare < 120, `${n}: golden rare food came up ${rare} times in 600 (wanted now and then)`);
    await ev(() => window.ronnieHero._debug.setFood(0, 'rare')); await sleep(300);
    C.ok(await ev(() => window.ronnieHero.trayScreen()[0].type) === 'rare', `${n}: the golden piece isn't in the tray`);
    await ev(() => { window.__buzz.length = 0; });
    {
      const t = await ev(() => window.ronnieHero.trayScreen()[0]), mm = await ev(() => window.ronnieHero.mouthScreen());
      await p.mouse.move(t.x, t.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(t.x + (mm.x - t.x) * i / 10, t.y + (mm.y - t.y) * i / 10); await sleep(40); } await p.mouse.up();
      await p.waitForFunction(() => window.homeFun.rare >= 1, null, { timeout: 6000 }).catch(() => {});
      C.ok(await ev(() => window.homeFun.rare >= 1), `${n}: feeding the golden piece didn't count`);
    }
    await sleep(2500);
    // the flat rain stays decoration (golden ones included)
    await ev(() => { document.getElementById('rain').style.display = ''; });
    const before = await ev(() => document.querySelectorAll('#rain span').length);

    // shaking the phone: harder rain; and the R key on a computer
    await ev(() => { document.getElementById('rain').innerHTML = ''; window.homeFun.shakes = 0; });
    await ev(() => { const mk = (x) => Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x, y: 0, z: 9.8 } }); dispatchEvent(mk(0)); dispatchEvent(mk(30)); });
    await sleep(2500);
    const heavy = await ev(() => document.querySelectorAll('#rain span').length);
    C.ok(await ev(() => window.homeFun.shakes) >= 1 && heavy > 12, `${n}: shaking the phone didn't make it rain harder (${heavy} pieces up)`);
    C.ok(await ev(() => [...document.querySelectorAll('#rain span')].every(s => getComputedStyle(s).pointerEvents === 'none')), `${n}: a flat falling piece can be grabbed`);
    await ev(() => { window.homeFun.shakes = 0; }); await p.keyboard.press('r'); await sleep(200);
    C.ok(await ev(() => window.homeFun.shakes) === 1, `${n}: R didn't shake the rain`);
    C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); await b.close(); }
  return C.fails;
}
