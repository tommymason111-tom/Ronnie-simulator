// THE GAME CLOSED ON YOU: after the phone shut the game (crash.js's rs_lastkill) or it hit an error (rs_lasterr) in the
// last 15 minutes, the title screen says what it was doing, so it can be passed on; clears it. Older ones don't show.
// Also: the READY card keeps the & in SEARCH & DESTROY (it used to be dropped).
import { readFileSync } from 'node:fs';
import { launch, newPage, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('lastclose'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true, oldmenu: true });      // (the note itself; the lobby shows what's in it on a page of its own: newlobby.test.mjs)
    await p.addInitScript(() => { try { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); const now = Date.now();
      localStorage.setItem('rs_lastkill', JSON.stringify({ at: now - 60000, st: 'new game: snd', p: 'pub', md: 'roam', fk: 4, mem: 900, v: '9.9.9' }));
      localStorage.setItem('rs_lasterr', JSON.stringify({ at: now - 30000, k: 'error', m: 'boom <b>x</b>', s: 'snd.js:10', p: 'pub', md: 'snd', v: '9.9.9' })); } catch (e) {} });
    await p.goto('http://game.local/index.html'); await sleep(3500);
    const r = await p.evaluate(() => { const el = document.getElementById('last-close'); if (!el) return null; const d = el.querySelector('.lc-dot').getBoundingClientRect(), more = el.querySelector('.lc-more');
      const t = document.querySelector('#logo .l2'), tr = t ? t.getBoundingClientRect() : null;
      return { text: el.textContent, html: el.innerHTML, dot: el.querySelector('.lc-n').textContent, warn: /\uE05A/.test(el.querySelector('.lc-dot').textContent), folded: more.hidden, on: d.width > 0 && d.top >= 0 && d.right <= innerWidth, corner: d.width <= 40 && d.top < 80, clearTitle: !tr || d.left >= tr.right - 2 || d.top >= tr.bottom || d.bottom <= tr.top }; });
    C.ok(r && r.dot === '2' && r.warn && r.folded, `the note isn't a small folded circle counting the problems: ${JSON.stringify(r)}`);
    C.ok(r && r.on && r.corner, `the circle isn't in the corner row: ${JSON.stringify(r)}`);
    // it sat right on FRIENDS (2.31.121-125): never on any corner button, never in the middle, the details neither
    const hit = (sel) => p.evaluate((sel) => { const a = document.querySelector('#last-close .lc-dot').getBoundingClientRect(), out = [];
      for (const e of document.querySelectorAll(sel)) { if (!e.checkVisibility()) continue; const b = e.getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(e.id); }
      const W = innerWidth, H = innerHeight; if (a.right > W * 0.3 && a.left < W * 0.7 && a.bottom > H * 0.3 && a.top < H * 0.7) out.push('the middle');
      return { out, fr: !!document.getElementById('fr-open') }; }, sel);
    const h1 = await hit('#cog, #lb-open, #fr-open, #fr-bell, #rejoin-btn'); C.ok(h1.fr && !h1.out.length, 'the circle covers: ' + JSON.stringify(h1));
    C.ok(r && r.clearTitle, `the circle covers the title: ${JSON.stringify(r)}`);
    C.ok(r && /PHONE CLOSED THE GAME/.test(r.text) && /new game: snd/.test(r.text) && /4 fake players/.test(r.text) && /900MB/.test(r.text), `the details don't say the phone closed the game: ${JSON.stringify(r)}`);
    C.ok(r && /LAST ERROR/.test(r.text) && /boom/.test(r.text) && !/<b>x/.test(r.html), `the last error isn't shown (or isn't cleaned): ${JSON.stringify(r)}`);
    await p.evaluate(() => document.querySelector('#last-close .lc-dot').click());
    const open = await p.evaluate(() => { const m = document.querySelector('#last-close .lc-more'), rc = m.getBoundingClientRect(); return !m.hidden && rc.width > 0 && rc.right <= innerWidth && rc.left >= 0 && parseFloat(getComputedStyle(m).fontSize) >= 10; });
    C.ok(open, 'tapping the circle doesn\'t open readable details on screen');
    const mid = await p.evaluate(() => { const a = document.querySelector('#last-close .lc-more').getBoundingClientRect(), W = innerWidth, H = innerHeight; return a.right > W * 0.3 && a.left < W * 0.7 && a.bottom > H * 0.3 && a.top < H * 0.7; });
    C.ok(!mid, 'the details cover the middle of the screen');
    await p.evaluate(() => document.querySelector('#last-close .lc-x').click());
    C.ok(await p.evaluate(() => document.querySelector('#last-close .lc-more').hidden && !!document.getElementById('last-close')), '\uE04C doesn\'t fold the details back into the circle');
    await p.evaluate(() => { document.querySelector('#last-close .lc-dot').click(); document.querySelector('#last-close .lc-clear').click(); });
    const gone = await p.evaluate(() => !document.getElementById('last-close') && !localStorage.getItem('rs_lastkill') && !localStorage.getItem('rs_lasterr'));
    C.ok(gone, 'CLEAR didn\'t clear the note');
    // an old one doesn't show
    await p.evaluate(() => localStorage.setItem('rs_lastkill', JSON.stringify({ at: Date.now() - 3600000, st: 'x' }))); await p.reload(); await sleep(3000);
    C.ok(await p.evaluate(() => !document.getElementById('last-close')), 'an hour-old close still shows on the title screen');
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
    // the READY card escapes, not drops, the &
    const rc = readFileSync(new URL('../js/readycheck.js', import.meta.url), 'utf8');
    C.ok(/replace\(\/&\/g, '&amp;'\)/.test(rc), 'readycheck.js drops & from mode names (SEARCH & DESTROY showed as SEARCH DESTROY)');
  } finally { await b.close(); }
  return C.fails;
}
