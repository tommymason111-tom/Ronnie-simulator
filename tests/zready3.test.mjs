// (not for the game's own suite: menus.test's own road into the pub, and what's on screen if it sticks)
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { problems } from './lib/memsweep.mjs';
export default async function () {
  const C = checker('zready3'), b = await launch();
  const settle = (p) => p.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || !(a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('#pause'))), null, { timeout: 4000 }).catch(() => {});
  const tapSel = async (p, sel) => { await settle(p); const r = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; }, sel); if (!r) return false;
    return Promise.race([p.touchscreen.tap(r.x, r.y).then(() => true), sleep(20000).then(() => false)]); };
  const onScreen = async (p, sel) => { await settle(p); return p.evaluate((s) => { const e = document.querySelector(s); if (!e) return { none: true }; const r = e.getBoundingClientRect(), u = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { in: r.width > 0 && r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1, top: !!u && (u === e || e.contains(u)), r: [Math.round(r.top), Math.round(r.bottom)], h: innerHeight }; }, sel); };
  for (let i = 0; i < 2; i++) {
    const name = 'phone', p = await newPage(b, { width: 390, height: 844, mobile: true }), t0 = Date.now();
        await p.goto('http://game.local/index.html?x=1', { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2500);
        // the settings cog: with SOUND & FEEL open (a long box) its CLOSE and are still on screen and on top
        await p.evaluate(() => { document.getElementById('cog').click(); }); await sleep(400);
        await p.evaluate(() => document.getElementById('set-mixbtn').click()); await sleep(900);
        for (const sel of ['#set-close', '#set-x']) { const o = await onScreen(p, sel); C.ok(o.in && o.top, `${name}: settings with SOUND & FEEL open: ${sel} isn't on screen / on top: ${JSON.stringify(o)}`); }
        await tapSel(p, '#set-close'); await sleep(400);
        C.ok(await p.evaluate(() => document.getElementById('settings').hidden), `${name}: the settings CLOSE didn't close it`);
        await p.evaluate(() => { document.querySelector('.playbtn').click(); }); await sleep(500);
        await p.evaluate(() => document.querySelector('#pick-solo').click()); await sleep(500);
        await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
        { const mpOnly = await p.evaluate(() => ['snd', 'imposter', 'prophunt'].filter(id => { const f = document.querySelector('.flip[data-id="' + id + '"]'); return f && f.offsetParent; }));      /* (multiplayer-only games aren't offered on your own) */
          C.ok(mpOnly.length === 0, `${name}: the solo pub menu offers multiplayer-only games: ${mpOnly.join(', ')}`); }
        await p.evaluate(() => { const f = document.querySelector('.flip[data-id="everyone"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(800);
        const tapped = await tapSel(p, '#lob .play'); await sleep(400);      // (LET'S EAT is the new lobby's PLAY now, js/lobbyui.js)
        const ls = await p.evaluate(() => document.getElementById('loadscreen').classList.contains('on') || document.body.classList.contains('ready'));
        C.ok(tapped && ls, `${name}: LET'S EAT tapped with a finger didn't start anything (tapped ${tapped}, loading ${ls})`);
    let last = '', ok = false; const seen = [], t1 = Date.now();
    while (Date.now() - t1 < 180000) { const s = await p.evaluate(() => ({ r: !!(window.RS && document.body.classList.contains('ready')), st: String(window.__crashStep || '') })).catch(e => ({ r: false, st: 'ERR ' + e.message.slice(0, 60) })); if (s.st !== last) { seen.push(((Date.now() - t0) / 1000).toFixed(0) + ' ' + s.st); last = s.st; } if (s.r) { ok = true; break; } await sleep(1000); }
    const st = ok ? '' : await p.evaluate(() => JSON.stringify({ body: document.body.className, load: document.getElementById('loadscreen').className, lt: document.getElementById('loadscreen').innerText.slice(0, 120), scr: [...document.querySelectorAll('.screen')].filter(e => e.offsetParent).map(e => e.dataset.s), lob: !!(document.getElementById('lob') && document.getElementById('lob').offsetParent), set: document.getElementById('settings').hidden, rs: !!window.RS })).catch(e => e.message);
    console.log(`  READY ${i}: ${ok ? '' : 'NEVER '}${((Date.now() - t0) / 1000).toFixed(0)} s; ${seen.join(' | ').slice(0, 500)} ${st}`); C.ok(ok, 'never ready: ' + st + ' ' + problems(p).slice(0, 2).join(' | ')); await p.close();
  }
  await b.close(); return C.fails;
}
