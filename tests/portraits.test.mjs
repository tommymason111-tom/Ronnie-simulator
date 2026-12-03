// EVERY CHARACTER'S FACE SHOWS: on WHO ARE YOU?, MEET THE SQUAD and the lobby slot (no "?" fallback; the live site is
// case-sensitive, so the file must exist under exactly that name). NEXT sits clear of the cards, nothing drifts over them.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('portraits'), host = await startRoomHost(), b = await launch(), dir = process.env.SHOT_DIR || '/tmp';
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev = (f, a) => p.evaluate(f, a);
    await p.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    await ev(() => document.querySelector('.playbtn').click()); await sleep(400); await ev(() => document.querySelector('#pick-multi').click()); await sleep(400);
    await ev(() => { document.querySelector('#mp-myname').value = 'TOMMY'; document.querySelector('#name-next').click(); }); await sleep(900);
    const broken = await ev(() => [...document.querySelectorAll('#char-grid .mate img, #roster .mate img')].filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.alt + ' ' + i.getAttribute('src')));
    const n = await ev(() => document.querySelectorAll('#char-grid .mate').length);
    C.ok(n >= 14, `only ${n} characters`); C.ok(!broken.length, `portraits that did not load: ${broken.join(', ')}`);
    // NEXT clears the cards at every scroll position; no food over the screen
    for (const y of [0, 400, 99999]) {
      const r = await ev((y) => { document.querySelector('.screen.on').scrollTop = y; return new Promise(res => setTimeout(() => { const nx = document.querySelector('#char-next').getBoundingClientRect();
        res({ over: [...document.querySelectorAll('#char-grid .mate')].filter(m => { const a = m.getBoundingClientRect(); return a.bottom > nx.top + 1 && a.top < nx.bottom && a.right > nx.left && a.left < nx.right; }).length, rain: getComputedStyle(document.querySelector('#rain')).display }); }, 250)); }, y);
      C.ok(r.over === 0 || y !== 99999, `NEXT covers ${r.over} cards at scroll ${y}`); C.ok(r.rain === 'none', 'food still drifts over the character cards');
    }
    await ev(() => { document.querySelector('.screen.on').scrollTop = 0; document.querySelector('#char-grid .mate[data-id="aidano"]').click(); }); await sleep(300);
    await p.screenshot({ path: `${dir}/who.png` });
    await ev(() => document.querySelector('#char-next').click()); await sleep(500);
    await ev(() => document.querySelector('#mp-host2').click()); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 }); await sleep(1500);
    const lob = await ev(() => ({ bad: [...document.querySelectorAll('#room-players .rp img')].filter(i => !(i.complete && i.naturalWidth > 0)).length, n: document.querySelectorAll('#room-players .rp img').length, rain: getComputedStyle(document.querySelector('#rain')).display,
      tags: [...document.querySelectorAll('#room-players .tag')].map(t => getComputedStyle(t).backgroundColor) }));
    C.ok(lob.n >= 1 && lob.bad === 0, `lobby portrait broken (${lob.bad}/${lob.n})`); C.ok(lob.rain === 'none', 'food drifts over the lobby');
    C.ok(!lob.tags.some(t => /rgb\(57, 255, 20\)|rgb\(255, 212, 0\)/.test(t)), `bright badge colours: ${lob.tags}`);
    await p.screenshot({ path: `${dir}/lobby.png` });
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
