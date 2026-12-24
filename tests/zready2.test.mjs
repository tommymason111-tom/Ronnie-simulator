// (not for the game's own suite: how long to "ready", straight into the pub, and what it was doing if it never is)
import { launch, newPage, checker } from './lib/game.mjs';
import { problems } from './lib/memsweep.mjs';
export default async function () {
  const C = checker('zready2'), b = await launch();
  for (let i = 0; i < 2; i++) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), t0 = Date.now(); await p.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
    const Z = (t) => new Promise(r => setTimeout(r, t));
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await Z(i ? 6000 : 2500);
    await p.evaluate(() => { document.querySelector('.playbtn').click(); }); await Z(500); await p.evaluate(() => document.querySelector('#pick-solo').click()); await Z(500);
    await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await Z(600);
    await p.evaluate(() => { const f = document.querySelector('.flip[data-id="everyone"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await Z(800);
    for (let k = 0; k < 20; k++) { const on = await p.evaluate(() => { const l = document.getElementById('loadscreen').classList.contains('on') || document.body.classList.contains('ready'); if (!l) { const e = document.querySelector('#lob .play'); if (e) e.click(); } return l; }); if (on) break; await Z(500); }
    let last = '', at = 0; const seen = []; let ok = false;
    while (Date.now() - t0 < 230000) { const s = await p.evaluate(() => ({ r: !!(window.RS && document.body.classList.contains('ready')), st: String(window.__crashStep || '') })).catch(e => ({ r: false, st: 'ERR ' + e.message.slice(0, 60) })); if (s.st !== last) { seen.push(((Date.now() - t0) / 1000).toFixed(0) + ' ' + s.st); last = s.st; at = Date.now(); } if (s.r) { ok = true; break; } await new Promise(r => setTimeout(r, 1000)); }
    console.log(`  READY ${i}: ${ok ? '' : 'NEVER '}${((Date.now() - t0) / 1000).toFixed(0)} s; ${seen.slice(-14).join(' | ').slice(0, 900)}`); C.ok(ok, `never ready; last: ${last}, for ${((Date.now() - at) / 1000).toFixed(0)} s; ${problems(p).slice(0, 2).join(' | ')}`); await p.close();
  }
  await b.close(); return C.fails;
}
