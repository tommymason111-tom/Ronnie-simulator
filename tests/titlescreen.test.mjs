// THE TITLE SCREEN at every size (an upright phone, an iPad both ways, a phone on its side, a computer):
//   - the trophy and cog icons never sit on the logo (they used to cover its letters on a phone)
//   - PLAY, MEET THE SQUAD, HOW TO PLAY and the devices row are all on screen and on top (nothing cut off)
//   - on an upright phone PLAY is down near your thumb and the bottom quarter is used (the devices row is down there)
//   - the device you're on lights up; the logo takes its bite out of the O
//   - PLAY crunches when pressed; the title tune starts after the first tap and stops off the title
import { launch, newPage, sleep, checker } from './lib/game.mjs';
const SIZES = [[390, 844, true], [820, 1180, true], [1180, 820, true], [844, 390, true], [1280, 720, false]];

export default async function () {
  const C = checker('titlescreen'), b = await launch();
  try {
    for (const [w, h, mobile] of SIZES) {
      const p = await newPage(b, { width: w, height: h, mobile }), n = `${w}x${h}`;
      try {
        await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 30000 }).catch(() => {});
        await sleep(1800);
        const r = await p.evaluate(() => {
          const lg = document.getElementById('logo'); lg.style.animation = 'none';      // (where it sits, not mid-wobble)
          const box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
          const hit = (a, c, pad = 2) => a[0] < c[2] + pad && c[0] < a[2] + pad && a[1] < c[3] + pad && c[1] < a[3] + pad;
          const out = { logo: box(lg), bit: lg.classList.contains('bit'), lit: [...document.querySelectorAll('#devrow .dev.on')].map(e => e.dataset.d) };
          for (const id of ['cog', 'lb-open']) { const c = box(document.getElementById(id)); out[id] = c; out[id + 'Hit'] = hit(out.logo, c); }
          out.bad = [];
          for (const s of ['.playbtn', '.smallrow [data-go="squad"]', '.smallrow [data-go="how"]', '#devrow', '#cog', '#lb-open']) {
            const e = document.querySelector('#start .screen[data-s="title"] ' + s); if (!e) { out.bad.push(s + ' missing'); continue; } const q = e.getBoundingClientRect();
            const u = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
            if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.bad.push(`${s} off the screen ${box(e)}`);
            else if (!u || !(u === e || e.contains(u) || (s === '#devrow' && u.closest('#devrow')))) out.bad.push(`${s} covered by ${u ? u.id || u.className || u.tagName : 'nothing'}`);
          }
          out.play = box(document.querySelector('.playbtn')); out.dev = document.getElementById('devrow') ? box(document.getElementById('devrow')) : [0, 0, 0, 0];
          return out; });
        C.ok(!r.cogHit && !r['lb-openHit'], `${n}: the corner icons sit on the logo: logo ${r.logo}, \uE05C ${r.cog}, \uE002 ${r['lb-open']}`);
        C.ok(!r.bad.length, `${n}: ${r.bad.join('; ')}`);
        C.ok(r.bit, `${n}: no bite out of the O`);
        C.ok(r.lit.length === 1 && r.lit[0] === (mobile ? 'touch' : 'pc'), `${n}: the devices row lit up ${r.lit.join(',') || 'nothing'}`);
        if (w === 390) {
          C.ok((r.play[1] + r.play[3]) / 2 > h * 0.6, `${n}: PLAY isn't down near the thumb (${r.play})`);
          C.ok(r.dev[3] > h * 0.9, `${n}: the bottom of the screen is empty (the devices row ends at ${r.dev[3]})`);
          // PLAY: a crunch (and its buzz) on the press; the tune after the first tap, gone once you're off the title
          await p.evaluate(() => { window.__sfxLog = []; });
          const tg = await p.evaluate(() => { const q = document.querySelector('.tagline').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
          await p.touchscreen.tap(tg[0], tg[1]); await sleep(900);
          const A = 'import("./js/audio.js")';
          const on = await p.evaluate(`${A}.then(A => !!(A.titlePlaying && A.titlePlaying()))`);
          C.ok(on, `${n}: the title tune didn't start after a tap`);
          // the eating bit (the logo's bite, tapping Ronnie, a caught snack) is a real recorded bite, not the old sawtooth beeps; the swallow is a real gulp
          await p.evaluate(() => { window.__sfxLog = []; window.__smpLog = []; window.__blipLog.length = 0; window.menuSfx('chomp'); window.menuSfx('gulp'); }); await sleep(1200);
          const hs = await p.evaluate(() => ({ sfx: window.__sfxLog.slice(), smp: (window.__smpLog || []).slice(), saw: window.__blipLog.filter(x => x[0] === 'sawtooth').length }));
          C.ok(hs.smp.some(k => /^bite_home_[1-4]$/.test(k)), `${n}: the home screen's bite isn't a recorded bite (${hs.sfx} / ${hs.smp})`);
          C.ok(hs.smp.some(k => /^gulp_/.test(k)) && !hs.saw, `${n}: the swallow isn't a recorded gulp, or the old beeps still play (${hs.smp}, ${hs.saw} sawtooth)`);
          const pb = await p.evaluate(() => { const q = document.querySelector('.playbtn').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
          await p.touchscreen.tap(pb[0], pb[1]); await sleep(900);
          C.ok(await p.evaluate(() => (window.__sfxLog || []).includes('crunch')), `${n}: PLAY didn't crunch`);
          C.ok(await p.evaluate(() => document.querySelector('#start .screen.on').dataset.s === 'players'), `${n}: PLAY didn't go on`);
          C.ok(!(await p.evaluate(`${A}.then(A => !!(A.titlePlaying && A.titlePlaying()))`)), `${n}: the title tune still playing off the title`);
        }
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
        console.log(`  ${n}: logo ${r.logo}, \uE05C ${r.cog}, \uE002 ${r['lb-open']}, PLAY ${r.play}, devices ${r.dev}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}
