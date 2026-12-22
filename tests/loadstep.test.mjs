// EVERYONE ON A LOADING SCREEN MOVES AS SMOOTHLY AS THE WALKERS (js/loadart.js sheet / stander / frames / SHEET; the owner,
// 2026-12-08: "some of the people that used to vanish now stutter/lag; the others move fine", and after 2.31.312: "fix the
// jittering it's still happening"). Each person is a sheet of frames moved (or faded) by Web Animations. What made some
// of them jitter:
//   - their frames sat on a moving sheet too big for Safari, which keeps a moving layer over 2000 SCREEN px a side (1024
//     CSS px when memory runs low, as while a level builds) as tiles and paints only the ones in view, so the frame coming
//     next wasn't painted in time. 2.31.312 measured the sheets at 2 px a CSS px, but an iPhone's screen has 3: the
//     standers' sheets, 1900 at 2x, were 2850 on the owner's phone
//   - each frame change slid the sheet across (or faded two sheets across) over the last 0.0004 of the loop: 1-1.4 ms on a
//     stander's loop, so a 60 Hz screen caught about one change in twelve halfway (half of one pose and half of the next,
//     or see-through)
//   - their gestures were stepped at 5 frames a second (20 frames over 3.6 s); someone standing has only the gesture
// So, at every size: every person's moving picture layer is at most 2000 screen px and 1024 CSS px a side; the standers'
// frames change at least every 160 ms (100 on a phone); and, every frame of 4 s at 60 Hz and again at uneven frame times
// (6 to 40 ms), each person's animations are set to that moment and read back: every sheet must show exactly one whole
// frame (no sheet part-way between two, no sheet half faded) and each person's position must move at an even pace (a
// walker's speed the same every frame; a stander's breathing sway changing speed only gently).
// On an upright iPhone (3x), an upright phone (2x), a tablet (2x) and a computer. Fails before 2.31.337 (sheets 2850 px at
// 3x; ~250 in-between frames).
import { launch, newPage, checker, sleep } from './lib/game.mjs';

const PLACES = ['bedroom'];      // (the four drawn places have their own: loadink.test.mjs)
const SIZES = [[390, 844, 3, true], [390, 844, 2, true], [820, 1180, 2, true], [1920, 1080, 1, false]];
const MAXPX = 2000, MAXCSS = 1024, MAXSTEP = 160;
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
          const r = await p.evaluate(() => {
            const dpr = devicePixelRatio, ppl = [...document.querySelectorAll('#loadscreen .lsact .who')], out = [];
            for (const e of ppl) {
              const q = { who: e.dataset.who, stand: e.classList.contains('stand'), px: 0, css: 0, step: 0, mid: 0, n: 0, walk: '', sway: '', sw: 0 };
              for (const a of e.getAnimations({ subtree: true })) {
                const t = a.effect.target, kf = a.effect.getKeyframes(), D = a.effect.getTiming().duration;
                // (a switch from one frame (or sheet) to the next: two keyframes under 20 ms apart; how long it takes, in ms)
                for (let i = 1; i < kf.length; i++) { const g = (kf[i].computedOffset - kf[i - 1].computedOffset) * D; if (g > 0 && g < 20 && (kf[i].transform !== kf[i - 1].transform || kf[i].opacity !== kf[i - 1].opacity)) q.sw = Math.max(q.sw, g); }
                if (!kf.some(k => k.transform) || !t.classList.contains('shf')) continue;
                const s = Math.max(t.offsetWidth, t.offsetHeight); q.css = Math.max(q.css, s); q.px = Math.max(q.px, Math.round(s * dpr));
                const n = kf.length / 2; if (n > 1) q.step = Math.max(q.step, Math.round(a.effect.getTiming().duration / n));
              }
              out.push(q);
            }
            // (every frame, 60 Hz and uneven: each person's animations set to that moment, as the compositor would draw them)
            const anims = ppl.map(e => e.getAnimations({ subtree: true })), t0 = anims.flat().reduce((m, a) => Math.max(m, a.currentTime || 0), 0) + 123.4;
            anims.flat().forEach(a => a.pause());
            let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
            for (const uneven of [0, 1]) {
              const pos = ppl.map(() => []);
              for (let t = t0, k = 0; k < (uneven ? 160 : 240); k++, t += uneven ? 6 + rnd() * 34 : 1000 / 60) {
                ppl.forEach((e, i) => {
                  for (const a of anims[i]) a.currentTime = t;
                  for (const s of e.querySelectorAll('.shf')) {
                    const cell = s.parentElement, cs = getComputedStyle(s), m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform), oa = +cs.opacity, ob = +getComputedStyle(cell).opacity;
                    const off = (v, c) => Math.abs(v / c - Math.round(v / c)) * c > 0.05;
                    if (off(m.e, cell.offsetWidth) || off(m.f, cell.offsetHeight) || (oa > 0.001 && oa < 0.999) || (ob > 0.001 && ob < 0.999)) out[i].mid++;
                  }
                  out[i].n++; const bx = e.getBoundingClientRect(); pos[i].push([t, bx.left + bx.width / 2, bx.top]);
                });
              }
              pos.forEach((P, i) => {
                const q = out[i], vel = (c) => { const v = []; for (let j = 1; j < P.length; j++) v.push([(P[j][c] - P[j - 1][c]) / (P[j][0] - P[j - 1][0]), (P[j][0] + P[j - 1][0]) / 2]); return v; };
                const vx = vel(1), mv = vx.map(v => v[0]).filter(x => Math.abs(x) < 2).sort((a, b) => a - b)[vx.length >> 1] || 0;
                if (!q.stand) {
                  // (a walker: the same speed every frame; the jump back to the start at the end of a lap, and the restaurant's
                  // pair once they've turned to go in at the door, left out, with the frames either side of those)
                  const ok = vx.map(v => Math.abs(v[0]) < 2 && Math.abs(v[0]) > Math.abs(mv) * 0.2), vs = vx.map(v => v[0]).filter((x, j) => ok[j] && ok[j - 1] !== false && ok[j + 1] !== false);
                  if (Math.abs(mv) > 0.005 && vs.length > 20) q.walk = Math.max(+q.walk || 0, Math.max(0, ...vs.map(x => Math.abs(x - mv))) / Math.abs(mv)).toFixed(3);
                } else {
                  // (someone standing: their sway and breath, side to side and their head's height, changing speed only gently)
                  let a = 0; for (const c of [1, 2]) { const v = vel(c); for (let j = 1; j < v.length; j++) a = Math.max(a, Math.abs(v[j][0] - v[j - 1][0]) / (v[j][1] - v[j - 1][1])); }
                  q.sway = Math.max(+q.sway || 0, a * 1000).toFixed(4);
                } });
            }
            anims.flat().forEach(a => a.play());
            return out;
          });
          for (const q of r) {
            console.log(`  ${w}x${h}@${dsf} ${place} ${q.who}: sheet ${q.px}px (${q.css} css), a frame every ${q.step}ms; frames switch in ${(q.sw * 1000).toFixed(2)} µs, ${q.mid} in-between of ${q.n} frames; ${q.walk ? `walking pace off by ${(q.walk * 100).toFixed(1)}% at most` : q.sway ? `sway's speed changes ${q.sway} px/s a ms at most` : '(not walking across just now)'}`);
            C.ok(q.px <= MAXPX && q.css <= MAXCSS, `${w}x${h}@${dsf} ${place}: ${q.who}'s moving sheet is ${q.px} screen px, ${q.css} CSS px (Safari tiles layers over ${MAXPX} / ${MAXCSS}: stutters)`);
            if (q.stand && !(SLOW_OK[place] || []).includes(q.who)) C.ok(q.step <= MAXSTEP, `${w}x${h}@${dsf} ${place}: ${q.who}, standing about, gestures a frame every ${q.step} ms (stepping, nothing else moving them: under ${MAXSTEP})`);
            // (a switch takes 0.4 microseconds at most now, so a frame of the screen lands in one about once in 40,000: allow one)
            C.ok(q.sw < 0.01, `${w}x${h}@${dsf} ${place}: ${q.who}'s frames take ${q.sw.toFixed(2)} ms to switch (a screen frame caught halfway shows half of one pose and half the next, or the person see-through: jitter)`);
            C.ok(q.mid <= 1, `${w}x${h}@${dsf} ${place}: ${q.who} caught between two frames ${q.mid} times in ${q.n} (half one pose, half the next, or see-through: jitter)`);
            if (q.walk) C.ok(+q.walk < 0.01, `${w}x${h}@${dsf} ${place}: ${q.who} walks at an uneven pace (off by ${(q.walk * 100).toFixed(1)}% frame to frame)`);
            if (q.sway) C.ok(+q.sway < 0.1, `${w}x${h}@${dsf} ${place}: ${q.who}'s sway jerks (its speed changes ${q.sway} px/s in a ms)`);
          }
          C.ok(r.length > 0, `${w}x${h}@${dsf} ${place}: nobody there`);
          await p.evaluate(() => { window.__ls('go'); LoadArt.stop(); document.getElementById('loadscreen').classList.remove('on'); });
        }
        C.ok(!p.errors.length, `${w}x${h}@${dsf}: page errors ${p.errors.slice(0, 2).join('; ')}`);
      } catch (e) { C.ok(false, `${w}x${h}@${dsf}: ${e.message.slice(0, 300)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
