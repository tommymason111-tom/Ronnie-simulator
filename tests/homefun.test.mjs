// THE HOME SCREEN'S EXTRAS (js/homefun.js), on an upright phone (390x844):
//   - the growth bar fills with every bite (a rare golden piece fills it a lot) and his belly grows
//   - the buttons crack as he fills (PLAY first), and the cracks never take a tap (PLAY and the cog still work), the writing stays readable
//   - full: the screen shatters and the home screen starts again (bar empty, no cracks, no glass left, nothing in the way of a tap)
//   - left alone he falls asleep (eyes shut, zzz) and a tap wakes him; a tap on him knocks him back
//   - the golden rare food turns up now and then (but only now and then) and is worth more
//   - shaking the phone (or R) makes the food rain harder; a bite buzzes the phone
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

    // growth: a bite fills the bar and buzzes; the belly follows; a golden piece is worth more
    await ev(() => { window.__buzz = []; navigator.vibrate = (x) => { window.__buzz.push(x); return true; }; window.homeFun.buzzes.length = 0; });
    const g0 = await ev(() => window.homeFun.growth);
    await ev(() => window.menuFed('burger')); await sleep(300);
    const g1 = await ev(() => window.homeFun.growth);
    C.ok(g0 === 0 && g1 > 0, `${n}: a bite didn't fill the growth bar (${g0} -> ${g1})`);
    C.ok(await ev(() => window.__buzz.length > 0), `${n}: eating didn't buzz the phone`);
    await ev(() => window.menuFed('rare')); await sleep(300);
    const g2 = await ev(() => window.homeFun.growth);
    C.ok(g2 - g1 > (g1 - g0) * 2, `${n}: the rare food wasn't worth much more (${g1} -> ${g2})`);
    await p.waitForFunction(() => window.ronnieHero._debug.bellyU > (window.homeFun.growth / 100) * 0.7, null, { timeout: 8000 }).catch(() => {});
    C.ok(await ev(() => window.ronnieHero._debug.bellyU > 0.1 && document.querySelector('#grow i').style.width === window.homeFun.growth + '%'), `${n}: his belly or the bar didn't follow`);

    // the cracks: none at first; PLAY first; then the others; never in the way of a tap
    await ev(() => window.homeFun.reset()); await sleep(300);
    C.ok(await ev(() => !document.getElementById('cracks')), `${n}: cracks with nothing eaten`);
    await ev(() => window.homeFun.grow(40)); await sleep(700);
    const c1 = await ev(() => { const s = document.getElementById('cracks'); return s ? s.querySelectorAll('path').length : 0; });
    await ev(() => window.homeFun.grow(30)); await sleep(700);
    const c2 = await ev(() => { const s = document.getElementById('cracks'); return s ? s.querySelectorAll('path').length : 0; });
    C.ok(c1 > 0 && c2 > c1, `${n}: the cracks didn't spread as he filled up (${c1} -> ${c2} lines)`);
    const clear = await ev(() => { const s = document.getElementById('cracks'), cs = getComputedStyle(s); const out = [];
      for (const sel of ['.playbtn', '#cog']) { const q = document.querySelector(sel).getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); out.push(!!e && (e === document.querySelector(sel) || document.querySelector(sel).contains(e))); }
      const r = s.getBoundingClientRect(); out.push(cs.pointerEvents === 'none');
      // nothing of the cracks over the middle of PLAY (its writing)
      const pb = document.querySelector('.playbtn').getBoundingClientRect(), pts = [...s.querySelectorAll('path')].flatMap(pa => pa.getAttribute('d').match(/-?[\d.]+ -?[\d.]+/g).map(t => t.split(' ').map(Number)));
      out.push(!pts.some(([x, y]) => Math.abs(x - (pb.left + pb.width / 2)) < pb.width * 0.3 && y > pb.top && y < pb.bottom)); return out; });
    C.ok(clear.every(Boolean), `${n}: cracks block a tap or run over the writing (${clear})`);
    await ev(() => { window.__go = null; });
    const pb = await ev(() => { const q = document.querySelector('.playbtn').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    await p.touchscreen.tap(pb[0], pb[1]); await sleep(900);
    C.ok(await ev(() => document.querySelector('#start .screen.on').dataset.s === 'players'), `${n}: PLAY didn't work while cracked`);
    await ev(() => { document.querySelector('#start .screen.on .backbtn, #start .screen.on [data-back]') && document.querySelector('#start .screen.on .backbtn, #start .screen.on [data-back]').click(); }); await sleep(900);
    await p.waitForFunction(() => document.querySelector('#start .screen.on').dataset.s === 'title', null, { timeout: 6000 }).catch(() => {});

    // full: it shatters, never traps a tap, and resets
    await ev(() => { window.homeFun.act = performance.now(); window.homeFun.grow(100); }); await sleep(900);
    C.ok(await ev(() => window.homeFun.shattering && !!document.getElementById('shatter')), `${n}: it didn't shatter when he was full`);
    C.ok(await ev(() => getComputedStyle(document.getElementById('shatter')).pointerEvents === 'none' && (() => { const q = document.querySelector('#cog').getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !e.closest('#shatter'); })()), `${n}: the shattering glass is in the way of a tap`);
    await p.waitForFunction(() => !window.homeFun.shattering && !document.getElementById('shatter'), null, { timeout: 8000 }).catch(() => {});
    C.ok(await ev(() => window.homeFun.growth === 0 && !document.getElementById('shatter') && !document.getElementById('cracks') && document.querySelector('#grow i').style.width === '0%'), `${n}: the home screen wasn't reset after the shatter`);
    await p.waitForFunction(() => window.ronnieHero._debug.bellyU < 0.05, null, { timeout: 8000 }).catch(() => {});
    C.ok(await ev(() => window.ronnieHero._debug.bellyU < 0.05), `${n}: his belly didn't go back`);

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
    await ev(() => { window.homeFun.reset(); window.__buzz.length = 0; });
    {
      const t = await ev(() => window.ronnieHero.trayScreen()[0]), mm = await ev(() => window.ronnieHero.mouthScreen());
      await p.mouse.move(t.x, t.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(t.x + (mm.x - t.x) * i / 10, t.y + (mm.y - t.y) * i / 10); await sleep(40); } await p.mouse.up();
      await p.waitForFunction(() => window.homeFun.rare >= 1, null, { timeout: 6000 }).catch(() => {});
      C.ok(await ev(() => window.homeFun.rare >= 1 && window.homeFun.growth >= 30), `${n}: feeding the golden piece didn't count (${await ev(() => [window.homeFun.rare, window.homeFun.growth])})`);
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
