// MAIN MENU asks "Leave the game?" ONCE (the owner: it asked twice). On a phone a tap clicks on finger-up (fasttap.js)
// and swallows the phone's own late click for 0.7s, but the confirm box held the page longer than that, so the late
// click got through after it and asked again. Upright phone, in a room (pretended), the pause menu's MAIN MENU tapped.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('leaveonce'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    let asked = 0; p.on('dialog', async d => { asked++; await sleep(1500); await d.dismiss().catch(() => {}); });      // (someone reading the question for 1.5s, then CANCEL)
    await p.evaluate(() => { Object.defineProperty(RS.net, 'connected', { get: () => true, configurable: true }); RS.net.send = () => {}; document.getElementById('menu-btn').click(); });
    await sleep(800);
    await p.tap('#pause-quit', { timeout: 90000 });      // (a machine with no graphics chip draws a frame every few seconds just after the pub's in, the old version's too)
    await sleep(3500);
    C.ok(asked === 1, `MAIN MENU asked ${asked} times (should be once)`);
    C.ok(await p.evaluate(() => /index\.html/.test(location.href) && !!window.RS), 'CANCEL left the game anyway');
    C.ok(p.errors.length === 0, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
