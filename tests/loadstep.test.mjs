// EVERYONE ON A LOADING SCREEN MOVES AS SMOOTHLY AS THE WALKERS (js/loadart.js sheet / stander / SHEET; the owner,
// 2026-12-08: "some of the people that used to vanish now stutter/lag; the others move fine"). The ones standing about
// (waving, chatting, Lewis polishing his car) were different from the walkers in two ways:
//   - their frames sat on a moving sheet ~4000 device px wide; Safari keeps a moving layer over 2000 px a side as tiles and
//     paints only the ones in view, so the frame coming next wasn't painted in time (and not at all while the level built);
//     the walkers' sheets are ~1300 wide and were smooth
//   - their gestures were stepped at 5 frames a second (20 frames over 3.6 s): a walker's steps are as slow, but they glide
//     across the screen too; someone standing has only the gesture
// So: every person's moving picture layer is at most 2000 device px a side, and the standers' frames change at least
// every 160 ms (100 on a phone). Also samples each person's frame-to-frame motion for a couple of seconds and prints it.
// On an upright phone (2x), a tablet (2x) and a computer.
import { launch, newPage, checker, sleep } from './lib/game.mjs';

const PLACES = ['pub', 'shop', 'garden', 'restaurant', 'bedroom'];
const SIZES = [[390, 844, 2, true], [820, 1180, 2, true], [1920, 1080, 1, false]];
const MAXPX = 2000, MAXSTEP = 160;
// (the bedroom's Ronnie mashing his pad: two poses flicking on purpose, slowly; not a gesture to smooth)
const SLOW_OK = { bedroom: ['ronnie'] };

export default async function () {
  const C = checker('loadstep'), b = await launch();
  try {
    for (const [w, h, dsf, mobile] of SIZES) {
      const p = await newPage(b, { width: w, height: h, mobile, dsf });
      try {
        await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
        await p.goto('http://game.local/index.html?inkseed=5', { waitUntil: 'commit', timeout: 0 });
        await p.waitForFunction(() => window.__howto && window.__lsShow && window.LoadArt && window.InkFolk, null, { timeout: 120000 });
        await p.evaluate(() => InkFolk.preload()); await p.waitForFunction(() => !InkFolk.pending(), null, { timeout: 60000 });
        for (const place of PLACES) {
          await p.evaluate((place) => { window.__lsShow(place, 'everyone'); window.__ls('place'); }, place);
          await sleep(700); await p.evaluate(() => LoadArt.ready());
          const r = await p.evaluate(async () => {
            const dpr = devicePixelRatio, ppl = [...document.querySelectorAll('#loadscreen .lsact .who')], out = [];
            for (const e of ppl) {
              const q = { who: e.dataset.who, stand: e.classList.contains('stand'), px: 0, step: 0, moves: [] };
              for (const a of e.getAnimations({ subtree: true })) {
                const t = a.effect.target, kf = a.effect.getKeyframes(); if (!kf.some(k => k.transform) || !t.classList.contains('shf')) continue;
                q.px = Math.max(q.px, Math.round(Math.max(t.offsetWidth, t.offsetHeight) * dpr));
                const n = kf.length / 2; if (n > 1) q.step = Math.max(q.step, Math.round(a.effect.getTiming().duration / n));
              }
              out.push(q);
            }
            // (frame to frame: where each one is and which of their frames shows, every frame for 2 s)
            const shown = (e) => [...e.querySelectorAll('.shf')].filter(s => +getComputedStyle(s).opacity > 0.5 && +getComputedStyle(s.parentElement).opacity > 0.5).map(s => getComputedStyle(s).transform).join('|');
            const last = out.map(() => null); let t0 = performance.now(), prev = t0;
            await new Promise(res => { const f = (now) => { ppl.forEach((e, i) => { const b = e.getBoundingClientRect(), s = shown(e), L = last[i];
              if (L) out[i].moves.push([+(b.left - L.x).toFixed(1), s !== L.s ? 1 : 0, Math.round(now - prev)]); last[i] = { x: b.left, s }; }); prev = now;
              if (now - t0 < 2000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
            for (const q of out) { const m = q.moves, ch = m.filter(v => v[1]).length, dx = m.map(v => Math.abs(v[0]));
              q.motion = `${m.length} samples, frame changed ${ch}x (${(ch / 2).toFixed(1)}/s), step ${(dx.reduce((a, b) => a + b, 0) / (dx.length || 1)).toFixed(1)}px avg ${Math.max(0, ...dx).toFixed(1)}px max`; delete q.moves; }
            return out;
          });
          for (const q of r) {
            console.log(`  ${w}x${h} ${place} ${q.who}: sheet ${q.px}px, a frame every ${q.step}ms; ${q.motion}`);
            C.ok(q.px <= MAXPX, `${w}x${h} ${place}: ${q.who}'s moving sheet is ${q.px} device px (Safari tiles layers over ${MAXPX}: stutters)`);
            if (q.stand && !(SLOW_OK[place] || []).includes(q.who)) C.ok(q.step <= MAXSTEP, `${w}x${h} ${place}: ${q.who}, standing about, gestures a frame every ${q.step} ms (stepping, nothing else moving them: under ${MAXSTEP})`);
          }
          C.ok(r.length > 0, `${w}x${h} ${place}: nobody there`);
          await p.evaluate(() => { window.__ls('go'); LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); });
        }
        C.ok(!p.errors.length, `${w}x${h}: page errors ${p.errors.slice(0, 2).join('; ')}`);
      } catch (e) { C.ok(false, `${w}x${h}: ${e.message.slice(0, 300)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
