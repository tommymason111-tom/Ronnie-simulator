// THE UPDATE NOTES ARE FETCHED LAST (js/updates.js, menu.js gameNotes; 2.31.537: they were 60% of js/menu.js, which every phone fetched before the menu came up). On an upright phone:
//   the title's up before anybody asks for them; opening the settings asks at once and ABOUT shows this version's; no signal says so, and opening it again has another go
import { launch, newPage, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('notes'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), asked = []; let down = true, menuUp = 0;
    await p.route('**/js/updates.js*', async (r) => { asked.push(Date.now()); if (down) return r.abort(); await sleep(150); return r.fallback(); });
    await p.goto('http://game.local/index.html', { waitUntil: 'commit', timeout: 25000 }); await p.waitForFunction(() => window.__menuShow, null, { timeout: 25000 }); menuUp = Date.now();
    C.ok(!asked.length || asked[0] >= menuUp - 50, `the notes were asked for ${menuUp - asked[0]} ms before the menu's own script had run`);
    const about = () => p.evaluate(async () => { document.querySelector('#cog').click(); document.querySelector('#settings .set-tab[data-tab="about"]').click(); const q = (s) => document.querySelector(s); for (let i = 0; i < 40 && !q('#set-updates').textContent; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 300));
      const o = { v: q('#set-version').textContent, n: document.querySelectorAll('#set-updates .upd').length, first: (q('#set-updates .upd b') || q('#set-updates')).textContent, date: q('#set-date-row').hidden ? '' : q('#set-date').textContent }; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return o; });
    const off = await about(); C.ok(off.n === 0 && /signal/i.test(off.first) && !off.date && /^v\d/.test(off.v), `with no signal: ${JSON.stringify(off)}`);
    down = false; await about(); await p.waitForFunction(() => document.querySelectorAll('#set-updates .upd').length > 3, null, { timeout: 8000 }).catch(() => {}); const on = await about();
    C.ok(on.n > 300 && on.first.startsWith(on.v) && /20\d\d/.test(on.date), `with it back: ${on.n} updates, the first "${on.first}" for ${on.v}, dated "${on.date}"`); const k = asked.length; await about(); C.ok(asked.length === k, 'they were fetched twice');
    if (process.env.SHOT) { await p.evaluate(() => { document.querySelector('#cog').click(); document.querySelector('#settings .set-tab[data-tab="about"]').click(); }); await sleep(400); await p.screenshot({ path: process.env.SHOT }); }
    C.ok(!(p.errors || []).length, `page errors: ${(p.errors || []).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
