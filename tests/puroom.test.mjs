// A POWER-UP'S CARD AS THE HOST OF A ROOM (pustuck.test.mjs has the rest): the reel card goes once it lands, the pause menu
// (the game runs on behind it in a room) leaves the power-up running, and its chip goes when it's over. A phone held upright.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
export default async function () {
  const C = checker('puroom'), host = await startRoomHost(), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=1&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const ev = (f, a) => p.evaluate(f, a);
    await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === 1 && [...m.net.players.values()].every(q => q.ready && q.char); }, null, { timeout: 240000 });
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="everyone"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await sleep(2000);
    const look = () => ev(() => { const e = document.getElementById('pu-reel'); return { host: RS.net.host, reel: !!(e && getComputedStyle(e).display !== 'none'), chips: document.getElementById('pu-hud').children.length, active: Object.keys(RS.powerups.active).join(','), on: RS.powerups.enabled() }; });
    await ev(() => { const P = RS.player, o = RS.powerups.place('double', P.head.clone(), 'tx'); o.y0 = P.head.y; });
    const until = (f) => p.waitForFunction(f, null, { timeout: 90000, polling: 300 }).then(() => true, () => false);
    await until(() => RS.powerups.active.double > 0); await until(() => getComputedStyle(document.getElementById('pu-reel')).display === 'none'); const a = await look();
    await ev(() => document.getElementById('menu-btn').click()); await sleep(1500); const b2 = await look(); await ev(() => { RS.powerups.active.double = Math.min(RS.powerups.active.double, 1.5); });      // (a slow test machine: its last second and a half)
    await until(() => !RS.powerups.active.double); await sleep(1000); const c = await look();
    console.log('  room:', JSON.stringify([a, b2, c]));
    C.ok(a.host && a.active === 'double' && !a.reel && a.chips === 1, 'after reel ' + JSON.stringify(a));
    C.ok(b2.active === 'double' && !b2.reel, 'paused ' + JSON.stringify(b2));
    C.ok(!c.reel && !c.chips && !c.active, 'over ' + JSON.stringify(c));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
