// AN OLD SAVED PAGE NEVER HANGS (index.html __checkVersion, __freshPage; an iPhone "stuck on loading after the crash", 2026-12-23). A phone that
// closed the page can bring back an older saved copy of it in the same tab:
//   - it moves itself to the newest version, though this tab has done so before (it was once a tab for each version);
//   - it asks for a file that's been updated since and gets the new one ("Importing binding name ... is not found"): the newest page is put on;
//   - (OLD=again,mixed,still picks the parts)
//   - and when the newest page is no newer (the update's still on its way out), it stops trying: never round and round.
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('oldpage'), b = await launch(), ON = (k) => !process.env.OLD || process.env.OLD.split(',').includes(k);
  const open = async (name, setup, q = '') => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); const went = []; p.on('framenavigated', f => { if (f === p.mainFrame()) { if (!/[?&]u=\d/.test(went[went.length - 1] || '')) loads++; went.push(f.url()); } }); let loads = 0;
    await setup(p); await p.goto('http://game.local/index.html' + q, { waitUntil: 'commit', timeout: 60000 }); return { p, loads: () => loads, went, name }; };
  const ver = (p, v) => p.route('**/version.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ v }) }));
  try {
    if (ON('again')) { // a newer version out, and this tab was put on it once already, a minute ago
      const t = await open('again', async p => { await ver(p, '9.9.9'); await p.addInitScript(() => { try { if (!sessionStorage.getItem('t_set')) { sessionStorage.setItem('t_set', '1'); sessionStorage.setItem('rs_reload_9.9.9', '1'); sessionStorage.setItem('rs_reloads', JSON.stringify([{ k: '9.9.9', t: Date.now() - 60000 }])); } } catch (e) {} }); });
      let ok = false; for (let i = 0; i < 80 && !ok; i++) { await sleep(250); ok = t.went.some(u => /[?&]v=9\.9\.9/.test(u)); }      // (the newest page tidies its own address as it opens, so it's where it's been that's looked at)
      C.ok(ok, 'an old page in a tab that had updated before stayed on the old version');
      await sleep(6000); C.ok(t.loads() <= 3, `it went round and round while the page stayed old (${t.loads()} loads)`); await t.p.context().close(); }
    if (ON('mixed')) { // the files mixed: the game's main file asks for something that isn't there any more
      let bad = true; const t = await open('mixed', async p => { await p.route('**/js/main.js*', async r => { if (!bad) return r.fallback(); bad = false; await r.fulfill({ contentType: 'text/javascript', body: "import { goneFromHere } from './config.js'; console.log(goneFromHere);" }); }); });
      await sleep(12000); const again = await t.p.evaluate(() => sessionStorage.getItem('rs_reloads') || '').catch(() => ''), ok = /mixed/.test(again) && t.loads() >= 2 && !bad;      // (the newest page tidies its own address, so it's the note it left that's looked at)
      C.ok(ok, 'old and new files mixed: the newest page was not put on'); C.ok(t.loads() <= 3, `mixed: ${t.loads()} loads`); await t.p.context().close(); }
    if (ON('still')) { // still mixed after that: it stops
      const t = await open('still mixed', async p => { await p.route('**/js/main.js*', r => r.fulfill({ contentType: 'text/javascript', body: "import { goneFromHere } from './config.js'; console.log(goneFromHere);" })); });
      await sleep(9000); C.ok(t.loads() >= 2 && t.loads() <= 4, `still mixed: ${t.loads()} loads (2 to 4 expected)`); await t.p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
