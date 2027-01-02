// THE PLACE KEPT FOR THE NEXT GAME (js/main.js keepPlace) IS LET GO OF WHEN IT SHOULD BE, and takes nothing with it that isn't its own. Upright phone, the real menus.
//   away      the page out of sight for 3 s: still kept. For half a minute: gone, its world out of memory. The people in the lobby were made after it, and keep their pictures (they lost their
//             skins with it: everything made since the place was, the lobby's too, went). PLAY then makes it again, and the time after that it's taken as it stands
//   graphics  the phone takes the graphics away while the menus are up: gone (its spare copies went long ago: it would come back blank), and PLAY gets into a game on a fresh page
// PLACE=bedroom
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { soloMenus } from './lib/memsweep.mjs';
const PLACE = process.env.PLACE || 'bedroom';
export default async function () {
  const C = checker('placegone'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), said = []; let loads = 0; p.on('console', m => { if (/place kept from the last game: gone/.test(m.text())) said.push(m.text()); }); p.on('load', () => loads++);
    await p.addInitScript(() => { window.__keepPlace = true; sessionStorage.setItem('rs_memcap', '99'); sessionStorage.setItem('rs_noup', '1');      /* (none put up from the lobby: tests/upahead) */ });
    const leave = async () => { await p.evaluate(() => window.__gameExit('title')); await sleep(2500); }, taken = () => p.evaluate(() => window.__placeKept || 0);
    const hide = (h) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await startGame(p, { place: PLACE, mode: 'roam' }); await sleep(1500); await leave();
    await hide(true); await sleep(3000); await hide(false); await sleep(200); C.ok(!said.length, 'away for 3 s: ' + said.join());
    await hide(true); await sleep(31000); C.ok(said.length === 1, 'away for half a minute: still kept'); await hide(false); await sleep(1500);
    const cdp = await p.context().newCDPSession(p); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(300); } C.ok(!(await p.evaluate(() => !!(window.__lastScene && window.__lastScene.deref()))), 'let go of, and still in memory');
    C.ok(!p.errors.length, 'in the lobby once it had gone: ' + p.errors.slice(0, 2).map(x => x.slice(0, 300)).join(' | '));
    await soloMenus(p, PLACE, 'roam'); C.ok(await taken() === 0, 'a place that had gone was taken'); await leave(); await soloMenus(p, PLACE, 'roam'); C.ok(await taken() === 1, 'PLAY again: made again, not taken'); await leave(); said.length = 0;
    await p.evaluate(() => { const c = [...document.querySelectorAll('#app > canvas')].find(c => c.id !== 'lob3' && c.getContext('webgl2')); window.__lastLose = c.getContext('webgl2').getExtension('WEBGL_lose_context'); window.__lastLose.loseContext(); }); await sleep(1000);
    C.ok(said.length === 1, 'the graphics gone: still kept'); await p.evaluate(() => window.__lastLose.restoreContext()); await sleep(1000); const n = loads;
    await soloMenus(p, PLACE, 'roam').catch(() => {}); C.ok(await p.waitForFunction(() => window.RS && RS.director.running, null, { timeout: 60000 }).then(() => true, () => false), 'the graphics gone: PLAY never got into a game'); C.ok(loads === n + 1, `the graphics gone: the page started again ${loads - n} times, not once`);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).map(x => x.slice(0, 300)).join(' | '));
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
