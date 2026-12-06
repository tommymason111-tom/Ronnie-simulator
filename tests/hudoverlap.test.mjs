// NOTHING ON THE HUD OVERLAPS ANYTHING ELSE (the owner's rule, 2026-12-03: an attack card may sit in the middle of the
// screen, but no card, panel, banner, timer, pill or button may sit on another). Every mode, on an upright phone first
// (390x844), then a phone on its side (844x390) and a computer (1280x720); in each: the opening (banners, film titles),
// a quiet moment, an attack card up with its countdown, a banner, and the receipt at the end. lib/hudoverlap.js lists the boxes.
// MODES=pub/everyone,restaurant/date VIEWS=390x844 STATES=open,room,quiet,card,receipt SHOTS=dir (room: S&D only)
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';
const LIST = (process.env.MODES || 'pub/everyone,pub/runpub,pub/bulkoffr,pub/sweep,garden/bbq,restaurant/date,shop/snd,garden/boss,pub/roam').split(',');
const VIEWS = (process.env.VIEWS || '390x844,844x390,1280x720').split(',').map(v => v.split('x').map(Number));
const STATES = (process.env.STATES || 'open,room,quiet,card,receipt').split(',');
export default async function () {
  const C = checker('hudoverlap'), b = await launch();
  try {
    for (const [W, H] of VIEWS) for (const pm of LIST) { const [place, mode] = pm.split('/');
      const p = await newPage(b, { width: W, height: H, mobile: W < 900 });
      try {
        await startGame(p, { place, mode, dev: false });
        const check = async (st) => { await p.evaluate(CHECK); const ov = await p.evaluate(() => window.__hudOverlap());
          if (SHOTS) await p.screenshot({ path: `${SHOTS}/ov_${mode}_${st}_${W}.png` }).catch(() => {});
          console.log(`  ${W}x${H} ${mode} ${st}: ${ov.length ? ov.map(o => `${o.a} x ${o.b} (${o.w}x${o.h})`).join('; ') : 'clear'}`);
          for (const o of ov) C.ok(false, `${W}x${H} ${mode} ${st}: ${o.a} overlaps ${o.b} by ${o.w}x${o.h} [${o.at}]`); };
        if (STATES.includes('open')) { await check('open'); await sleep(1500); await check('open2'); }
        // (Search & Destroy in a room, the shop open: the gun picker shut, PAUSE / CHAT / VOICE and the room chip up in the
        // corner. The score bar clears them (it sat on the mic, 2026-12-06), and the notes' words all show, whole: PICK
        // YOUR GUNS was cut to "PICK YOUR ..." with its icon on it). Shutting the shop the first time brings up the mode's
        // banner (introDue): it slides clear of all of them
        if (mode === 'snd' && STATES.includes('room')) {
          await p.evaluate(() => { const s = RS.director.snd; s.my.picked = true; s.introDue = true; s.closePicker(); const st = document.createElement('style'); st.id = '__room'; st.textContent = 'body.flat #chat-btn { display: block !important; } body.flat #vc-bar { display: flex !important; }'; document.head.append(st); const c = document.getElementById('mp-chip'); if (c) { c.classList.add('on'); c.textContent = '5 \u00b7 ABCD'; } });
          await sleep(1500); const there = await p.evaluate(() => ['chat-btn', 'vc-bar', 'mp-chip'].filter(id => { const e = document.getElementById(id); return e && e.checkVisibility(); }).join(',')); C.ok(there === 'chat-btn,vc-bar,mp-chip', `${W}x${H} snd room: only ${there} up`); await check('room');
          const cut = await p.evaluate(() => [...document.querySelectorAll('#sd-note span')].filter(e => e.checkVisibility()).flatMap(e => { const out = [], txt = e.textContent.trim();
            if (e.scrollWidth > e.clientWidth + 1) out.push(`"${txt}" cut off (${e.scrollWidth} > ${e.clientWidth})`);
            for (const n of e.childNodes) if (n.nodeType === 3) { const re = /\S+/g; let mm; while ((mm = re.exec(n.textContent))) { const r = document.createRange(); r.setStart(n, mm.index); r.setEnd(n, mm.index + mm[0].length); const lines = new Set([...r.getClientRects()].map(q => Math.round(q.top))); if (lines.size > 1) out.push(`"${mm[0]}" split over two lines`); } }
            const R = e.getBoundingClientRect(); if (R.right > innerWidth || R.left < 0) out.push(`"${txt}" off the screen`); return out; }));
          console.log(`  ${W}x${H} snd note text: ${cut.length ? cut.join('; ') : 'whole'}`);
          for (const c of cut) C.ok(false, `${W}x${H} snd: ${c}`);
          await p.evaluate(() => { document.getElementById('__room').remove(); const c = document.getElementById('mp-chip'); if (c) c.classList.remove('on'); const s = RS.director.snd; s.my.picked = false; if (s.phase === 'buy') s.openPicker(); }); await sleep(600); }      // (back as it was: the shop open)
        await sleep(+(process.env.WAITS || 3000));
        if (STATES.includes('quiet')) await check('quiet');
        if (STATES.includes('card')) {
          await p.evaluate(() => { const D = RS.director, fx = D.g.fx; fx.removeAll(); fx.cardT = -1; D.showAnnounce({ id: 'tommy', name: 'Tommy' }, 'pepsi', null); fx.setCountdown('NEXT ATTACK IN 12'); });
          await sleep(1800); await check('card'); await p.evaluate(() => { RS.director.g.fx.hideCard(); }); await sleep(800);
          await p.evaluate(() => { RS.director.g.fx.setCountdown('NEXT ATTACK IN 12'); RS.showBanner('TEST BANNER', 'IN THE MIDDLE'); }); await sleep(700); await check('banner'); }
        if (STATES.includes('receipt')) { await p.evaluate(() => { try { RS.director.end(); } catch (e) {} }); await sleep(2500); await check('receipt'); }
        C.ok(!p.errors.length, `${W}x${H} ${mode}: errors ${p.errors.slice(0, 2).join(' | ')}`);
      } catch (e) { C.ok(false, `${W}x${H} ${mode}: ${e.message.slice(0, 200)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
