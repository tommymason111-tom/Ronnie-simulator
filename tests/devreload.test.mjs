// DEVELOPER MODE AND AN UPDATE: the map picker starts developer mode on a page that reads a note in the tab. The update
// check used to reload that page into a newer version on the way in, and it came back as an ordinary free roam (the
// note was gone). Since 2.31.276 an update found once a game's on its way waits for the next loading screen (menu.js
// updateNow) instead: here the check answers "newer" a moment in, the page isn't reloaded, the update's noted, and PLAY
// still opens developer mode. And back on the title screen it's over (a normal game after it is normal)
import { launch, newPage, sleep, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('devreload'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route('**/version.json*', async (r) => { await sleep(12000); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ v: '9.9.9' }) }); });
    await p.addInitScript(() => { try { if (!sessionStorage.getItem('__once')) { sessionStorage.setItem('__once', '1'); sessionStorage.setItem('rs_dev', '1'); } } catch (e) {} });
    await p.goto('http://game.local/index.html?go=1&place=grid&mode=roam', { timeout: 120000 });
    const reloaded = await (async () => { for (let k = 0; k < 40; k++) { await sleep(1000); const v = await p.evaluate(() => /[?&]v=9\.9\.9/.test(location.search)).catch(() => false); if (v) return true; } return false; })();
    let dev = false;
    for (let k = 0; k < 120 && !dev; k++) { await sleep(1000);
      dev = await p.evaluate(() => { if (!window.RS || !document.body.classList.contains('ready')) return false; const bt = document.getElementById('play-flat'); if (bt && bt.offsetParent) bt.click(); return !!window.__devMode; }).catch(() => false); }
    C.ok(!reloaded, 'the update check reloaded the page while its game loaded (it waits for the next loading screen)');
    C.ok(await p.evaluate(() => window.__updateReady).catch(() => null) === '9.9.9', "the newer version found while the game loaded wasn't noted for the next loading screen");
    C.ok(dev, 'with an update found, PLAY started an ordinary game, not developer mode');
    // the title screen ends it
    await p.goto('http://game.local/index.html', { timeout: 120000 }); await sleep(1500);
    C.ok(await p.evaluate(() => sessionStorage.getItem('rs_dev') === null), "developer mode was still on after going back to the title screen");
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
