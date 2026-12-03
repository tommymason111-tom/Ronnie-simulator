// THE MENU'S FALLING FOOD (menu.js drop): every piece falls through the screen and goes at the bottom; none sits along the
// top (the owner saw them bunched there). Checked on the title and on the next screen, on an upright phone.
import { launch, newPage, checker } from './lib/game.mjs';

const look = () => [...document.querySelectorAll('#rain span')].map((s, i) => { s.dataset.k = s.dataset.k || String(Math.random()); const r = s.getBoundingClientRect(); return [s.dataset.k, r.top]; });
export default async function () {
  const C = checker('menurain'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html'); await p.waitForTimeout(4000);
    for (const where of ['title', 'next']) {
      if (where === 'next') { await p.evaluate(() => { const b = document.querySelector('.playbtn'); if (b) b.click(); }); await p.waitForTimeout(2500); }
      const shown = await p.evaluate(() => getComputedStyle(document.getElementById('rain')).display !== 'none');
      if (!shown) continue;
      const a = new Map(await p.evaluate(look)); await p.waitForTimeout(1500); const bb = await p.evaluate(look);
      let both = 0, stuck = 0;
      for (const [k, top] of bb) if (a.has(k)) { both++; if (top - a.get(k) < 25) stuck++; }
      C.ok(both >= 2, `${where}: hardly any food falling (${both})`);
      C.ok(!stuck, `${where}: ${stuck} of ${both} pieces aren't falling`);
      const atTop = bb.filter(([, t]) => t < 30 && t > -10).length; C.ok(atTop <= 2, `${where}: ${atTop} pieces sitting along the top`);
      const n = bb.length; C.ok(n < 20, `${where}: ${n} pieces on screen (they're not going)`);
    }
    for (const e of p.errors.slice(0, 3)) C.ok(false, e);
  } finally { await b.close(); }
  return C.fails;
}
