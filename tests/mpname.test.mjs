// MULTIPLAYER NAME: there's no name prompt; your saved username is your name in the room (and a change carries into the next room).
// A phone held upright (390x844, touch).
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
export default async function () {
  const C = checker('mpname'), host = await startRoomHost(), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { localStorage.setItem('rs_uname', 'big_ron_99'); } catch (e) {} });
    await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url)); await p.waitForTimeout(1000);
    const ev = (f, a) => p.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
    C.ok(await ev(() => !document.querySelector('#mp-myname, [data-s="mpname"]')), 'the name field/screen still exists');
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(500);
    C.ok(await ev(() => !!document.querySelector('.screen.on[data-s="mpchar"]') && !document.querySelector('.screen.on input[type=text], .screen.on input:not([type])')), 'multiplayer showed a name prompt');
    C.ok(await ev(() => /BIG_RON_99/.test(document.querySelector('#char-hello').textContent)), 'the hello does not use the saved username: ' + await ev(() => document.querySelector('#char-hello').textContent));
    await cl('#char-next'); await sleep(300); await cl('#mp-host2');
    await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on' && document.querySelector('.screen.on[data-s="room"]'), null, { timeout: 60000, polling: 300 });
    C.ok(await ev(() => ronnieMP.net.name === 'big_ron_99' || [...ronnieMP.net.players.values()].some(x => x.name === 'big_ron_99') || /big_ron_99/i.test(document.querySelector('.screen.on[data-s="room"]').textContent)), 'the room does not use the username');
    await cl('#room-leave'); await sleep(500);
    await ev(() => localStorage.setItem('rs_uname', 'ron_two'));
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(500);
    C.ok(await ev(() => /RON_TWO/.test(document.querySelector('#char-hello').textContent)), 'a changed username did not carry into the next room');
    C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
