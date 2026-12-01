// A wrong developer code never locks you out: it says so, and the right code still works after (a device locked by
// the old one-strike rule is freed when the menu loads)
import { launch, newPage, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('devcode'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.evaluate(() => { try { localStorage.setItem('rs_dev_locked', '1'); } catch (e) {} });
    await p.reload({ timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('set-dev'), null, { timeout: 60000 }); await sleep(800);
    const r = await p.evaluate(async () => {
      const $ = (s) => document.querySelector(s), w = (ms) => new Promise(r => setTimeout(r, ms));
      $('#settings').hidden = false; const was = { disabled: $('#set-dev').disabled, key: localStorage.getItem('rs_dev_locked') };
      $('#set-dev').click(); await w(100);
      for (const bad of ['NOPE', 'SLIM']) { $('#dev-pin').value = bad; $('#dev-go').click(); await w(100); }
      const after = { disabled: $('#set-dev').disabled, codeOpen: !$('#dev-code').hidden, msg: $('#dev-msg').textContent, key: localStorage.getItem('rs_dev_locked') };
      $('#dev-pin').value = 'fatty'; $('#dev-go').click(); await w(100);
      return { was, after, maps: !$('#dev-maps').hidden };
    });
    C.ok(!r.was.disabled && r.was.key === null, `an old lock wasn't cleared on load: ${JSON.stringify(r.was)}`);
    C.ok(!r.after.disabled && r.after.codeOpen && r.after.key === null && /WRONG/.test(r.after.msg), `a wrong code locked developer mode: ${JSON.stringify(r.after)}`);
    C.ok(r.maps, 'the right code after two wrong ones didn\'t open the map picker');
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
