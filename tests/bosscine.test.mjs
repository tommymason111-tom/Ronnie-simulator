// THE BOSS FIGHT'S INTRO SHOT: its camera starts near you, so your own body (playing as one of the squad, in a room) and
// anyone right by the camera are left out of the frames it draws (the screen used to be filled with your own back)
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
// on your own (you're Ronnie): the boss's line and Ronnie's caption up together, in his intro and in the fight, on a
// phone either way up: the caption's out of the line's way as soon as the line's there (or out of sight). The line's made
// long enough to reach where the caption was
async function capPart(C, b) {
  const p = await newPage(b, { width: 844, height: 390, mobile: true });
  await startGame(p, { place: 'garden', mode: 'boss' });
  await p.evaluate(() => { RS.renderer.setAnimationLoop(null); for (let i = 0; i < 300 && !document.querySelector('#boss-intro.plate'); i++) RS.sim(1 / 30); });
  let seen = 0;
  for (const part of ['intro', 'fight']) {
    if (part === 'fight') await p.evaluate(() => { for (let i = 0; i < 900 && (document.body.classList.contains('boss-cine') || !document.querySelector('#boss-hud.on')); i++) RS.sim(1 / 30); });
    for (const [W, H] of [[844, 390], [390, 844], [320, 568]]) {
      await p.setViewportSize({ width: W, height: H }); await sleep(800);
      const r = await p.evaluate(async (part) => {      // (the intro's held where its plate's up, or it'd be over by the second screen)
        const step = (n) => { for (let i = 0; i < n; i++) { if (part === 'intro') RS.director.boss.introT = 2.5; RS.sim(1 / 30); } }, B = RS.director.boss, $ = (s) => document.querySelector(s);
        const rect = (s) => { const e = $(s); if (!e || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.width > 2 ? r : null; };
        const line = part === 'intro' ? '#boss-intro .bi-q' : '#boss-hud .bh-say', long = (n) => 'I am having the lot of it and there is nothing you can do. '.repeat(n);
        B.sayT = 0; B.warnT = 0; if (part === 'intro') { $(line).textContent = 'Ronnie.'; } step(12);
        RS.ronnie.ev('hit.beer'); for (let i = 0; i < 60 && !RS.ronnie.caption(); i++) await new Promise((res) => setTimeout(res, 100));
        step(12); const was = rect('#ron-cap');
        const n = Math.ceil((was ? was.top : 200) / 40) + 1; if (part === 'intro') $(line).textContent = long(n); else { B.sayText = long(n); B.sayT = 30; B.warnT = 0; }
        step(2); const c = rect('#ron-cap'), q = rect(line);
        const out = { up: !!RS.ronnie.caption(), line: !!q, was: !!was, hit: !!(c && q && c.left < q.right && c.right > q.left && c.top < q.bottom && c.bottom > q.top), c: c && [c.top, c.bottom], q: q && [q.top, q.bottom] };
        B.sayT = 0; step(150); return out; }, part);
      seen += r.was ? 1 : 0;
      C.ok(r.up && r.line && !r.hit, `${W}x${H} ${part}: the boss's line and Ronnie's caption: ${JSON.stringify(r)}`);
    }
  }
  C.ok(seen >= 2, `the caption was only there to get out of the way ${seen} times`);
  C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  await p.context().close();
}

// PART=cine / cap for one of the two
export default async function () { const C = checker('bosscine'), PART = process.env.PART || '';
  if (PART !== 'cine') { const b = await launch(); try { await capPart(C, b); } finally { await b.close(); } }
  if (PART === 'cap') return C.fails;
  const host = await startRoomHost(), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); localStorage.setItem('rs_mp_char', 'lewis'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=2&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 2 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 90000 });
    await p.evaluate(() => document.getElementById('room-go').click()); await sleep(500);
    await p.evaluate(() => { document.querySelector('.scene[data-id="garden"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
    for (let k = 0; k < 4 && !(await p.evaluate(() => { const f = document.querySelector('.flip[data-id="boss"]'); return !f || f.classList.contains('sel'); })); k++) { await p.evaluate(() => document.querySelector('.flip[data-id="boss"]').click()); await sleep(400); }
    await p.evaluate(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(600);
    await p.evaluate(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); return document.body.classList.contains('boss-cine'); }, null, { timeout: 240000, polling: 300 });
    await p.evaluate(() => { const R = RS.renderer, r0 = R.render.bind(R); window.__cineSeen = []; R.render = (s, c) => { if (document.body.classList.contains('boss-cine')) { const sb = RS.selfBody && RS.selfBody(); window.__cineSeen.push((c === (RS.director.boss && RS.director.boss.cam) ? 'cine:' : 'other:') + (sb && sb.c ? sb.c.rag.group.visible : 'none')); } if (0) { const sb = RS.selfBody && RS.selfBody(); window.__cineSeen.push(sb && sb.c ? sb.c.rag.group.visible : 'none'); } return r0(s, c); }; });
    await p.waitForFunction(() => window.__cineSeen.filter(v => v.startsWith('cine')).length > 3, null, { timeout: 120000 }).catch(() => {});      // (a slow machine: its loading screen's still up for the first 20 s of this, and nothing but that's drawn)
    const seen = await p.evaluate(() => window.__cineSeen.slice(-40));
    C.ok(seen.filter(v => v.startsWith('cine')).length && seen.filter(v => v.startsWith('cine')).every(v => v === 'cine:false'), `your own body was drawn in the boss intro: ${JSON.stringify(seen.slice(0, 10))}`);
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); await host.close(); } return C.fails; }
