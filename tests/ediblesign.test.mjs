// THE LOBBY'S SIGN (js/lobbyui.js nibble): a tap anywhere on it is a bite of some letter, 21 finish it, the lobby being drawn again in
// between doesn't put it back, and it rests three seconds only once it's all gone. Left half eaten for 6.5 s, it grows back by itself. With a big crowd in, SEE EVERYONE is clear of it
import { launch, newPage, sleep, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('ediblesign'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { try { localStorage.setItem('rs_uname', 'big_ron_99'); } catch (e) {} });
    await p.goto('http://game.local/index.html'); await p.waitForFunction(() => window.LobbyUI && document.querySelector('.playbtn'), null, { timeout: 60000 }); await sleep(900);
    await p.evaluate(() => document.querySelector('.playbtn').click()); await p.waitForFunction(() => LobbyUI.state.pg === 'home', null, { timeout: 60000 }); await sleep(900);
    const st = () => p.evaluate(() => { const L = [...document.querySelectorAll('.lgo i')]; return [L.filter(e => e.classList.contains('bit')).length, L.filter(e => e.classList.contains('ate')).length]; }), bites = ([bit, ate], was) => bit + ate > was[0] + was[1] || ate > was[1];
    const B = await p.evaluate(() => { const A = [...document.querySelectorAll('.lgo i')].map(e => e.getBoundingClientRect()); return [Math.min(...A.map(r => r.left)), Math.min(...A.map(r => r.top)), Math.max(...A.map(r => r.right)), Math.max(...A.map(r => r.bottom))]; });
    let was = [0, 0]; for (let k = 0; k < 21; k++) { await p.touchscreen.tap(B[0] + (B[2] - B[0]) * (k % 2 ? 0.5 : 0.08 + 0.04 * k), B[1] + (B[3] - B[1]) * (k % 3 ? 0.25 : 0.8)); if (k % 5 === 4) await p.evaluate(() => { dispatchEvent(new Event('rs-lobby')); LobbyUI.act.tab('games'); LobbyUI.act.tab('home'); }); await sleep(50); const now = await st(); C.ok(bites(now, was), `tap ${k + 1} took no bite: ${was} -> ${now} (bitten, eaten)`); was = now; }
    C.ok(was[1] === 15, `21 taps didn't finish it: ${was}`); await p.waitForFunction(() => !document.querySelector('.lgo i.ate'), null, { timeout: 15000 }).catch(() => {}); C.ok((await st()).join() === '0,0', 'it never came back');
    await p.touchscreen.tap(190, 100); await sleep(80); C.ok((await st()).join() === '0,0', 'eaten again with no rest'); await sleep(3300); await p.touchscreen.tap(190, 100); await sleep(80); C.ok((await st()).join() !== '0,0', 'it can\'t be eaten again after the rest');
    await sleep(4000); C.ok((await st()).join() !== '0,0', 'it grew back too soon'); const one = await st(); await p.touchscreen.tap(190, 100); await sleep(4000); C.ok(bites(await st(), one), `another bite doesn't start the wait again: ${one} -> ${await st()}`); await sleep(3400); C.ok((await st()).join() === '0,0', `left alone, it never grew back: ${await st()}`);
    await p.evaluate(() => { if (!ronnieMP.net) ronnieMP.net = { connected: true, host: true, code: 'TEST', id: 'x', players: new Map(), send() {} }; const ch = ['ian', 'chloe', 'harry', 'ben', 'noah', 'lewis', 'alfie', 'tommy', 'dylan'], P = ronnieMP.net.players; P.clear(); for (let i = 1; i < 20; i++) P.set('t' + i, { id: 't' + i, name: 'mate_' + i, char: ch[(i - 1) % 9], ready: true }); dispatchEvent(new Event('rs-lobby')); });
    for (const [w, h] of [[390, 844], [360, 640], [390, 664], [430, 739], [820, 1180], [844, 390], [1280, 720]]) { await p.setViewportSize({ width: w, height: h }); await sleep(900); const r = await p.evaluate(() => { const z = LobbyUI.state.z || 1, m = document.getElementById('lob-more').getBoundingClientRect(), px = parseFloat(getComputedStyle(document.querySelector('.lgo')).fontSize) * z; return Math.round(m.height && m.top + 6 * z - Math.max(...[...document.querySelectorAll('.lgo .l2 i')].map(e => e.getBoundingClientRect().bottom)) - px * 0.147); }); C.ok(r >= 2 && r < 40, `${w}x${h}: SEE EVERYONE is ${r}px below the sign`); }
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
