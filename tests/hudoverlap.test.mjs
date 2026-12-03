// NOTHING ON THE HUD OVERLAPS ANYTHING ELSE (the owner's rule, 2026-12-03: an attack card may sit in the middle of the
// screen, but no card, panel, banner, timer, pill or button may sit on another). Every mode, on an upright phone first
// (390x844), then a phone on its side (844x390) and a computer (1280x720); in each: the opening (banners, film titles),
// a quiet moment, an attack card up with its countdown, a banner, and the receipt at the end. lib/hudoverlap.js lists the boxes.
// MODES=pub/everyone,restaurant/date VIEWS=390x844 STATES=open,quiet,card,receipt SHOTS=dir
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CHECK = fs.readFileSync(new URL('./lib/hudoverlap.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';
const LIST = (process.env.MODES || 'pub/everyone,pub/runpub,pub/chonkoffr,pub/sweep,garden/bbq,restaurant/date,shop/snd,garden/boss,pub/roam').split(',');
const VIEWS = (process.env.VIEWS || '390x844,844x390,1280x720').split(',').map(v => v.split('x').map(Number));
const STATES = (process.env.STATES || 'open,quiet,card,receipt').split(',');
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
