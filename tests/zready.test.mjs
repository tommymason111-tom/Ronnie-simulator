// (not for the game's own suite: how long to "ready", straight into the pub, and what it was doing if it never is)
import { launch, newPage, checker, problems } from './lib/game.mjs';
export default async function () {
  const C = checker('zready'), b = await launch();
  for (let i = 0; i < 2; i++) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), t0 = Date.now(); await p.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
    await p.goto('http://game.local/index.html?go=1&place=pub&mode=roam', { timeout: 180000 });
    let last = '', at = 0; const seen = []; let ok = false;
    while (Date.now() - t0 < 230000) { const s = await p.evaluate(() => ({ r: !!(window.RS && document.body.classList.contains('ready')), st: String(window.__crashStep || '') })).catch(e => ({ r: false, st: 'ERR ' + e.message.slice(0, 60) })); if (s.st !== last) { seen.push(((Date.now() - t0) / 1000).toFixed(0) + ' ' + s.st); last = s.st; at = Date.now(); } if (s.r) { ok = true; break; } await new Promise(r => setTimeout(r, 1000)); }
    console.log(`  READY ${i}: ${ok ? '' : 'NEVER '}${((Date.now() - t0) / 1000).toFixed(0)} s; ${seen.slice(-14).join(' | ').slice(0, 900)}`); C.ok(ok, `never ready; last: ${last}, for ${((Date.now() - at) / 1000).toFixed(0)} s; ${problems(p).slice(0, 2).join(' | ')}`); await p.close();
  }
  await b.close(); return C.fails;
}
