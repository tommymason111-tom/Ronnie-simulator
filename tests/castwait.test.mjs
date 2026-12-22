// HOW LONG A GAME WAITS FOR ITS PEOPLE (js/castwait.js), on a pretend clock: no browser, no time at all. A page held up drawing the level, a
// slow line bringing a dozen models down together, one unpacked at a time: never a reason to open Date Night with people nobody can see.
// Only a download that's really stopped is, and then it's asked for again. (The rule before: 25 seconds of the clock on the wall with nobody
// new, or a minute altogether. It gave up on each of the first four: at the first look after a minute, after 40 seconds stuck, after a minute, after 25 seconds)
import { patience } from '../js/castwait.js';
import { checker } from './lib/game.mjs';
// o: { keep, step(t) -> how long the page is stuck after this look (s), life(t) -> has anything come by t, busy(t), end } -> when it gave up, and how often it asked again
export function run(o, make = patience) {
  let t = 0, again = 0; const P = make({ keep: o.keep, now: 0, stirs: 0 });
  while (t < o.end) { t += 0.5 + (o.step ? o.step(t) : 0); const w = P.look(t * 1000, o.life ? o.life(t) : 0, o.busy ? o.busy(t) : 0); if (w === 'go') return { gave: t, again }; if (w === 'again') again++; }
  return { gave: null, again };
}
export default async function () {
  const C = checker('castwait'), F = Math.floor;
  // (GitHub: a look every few seconds, then stuck for 40 and 70 seconds; the rest arriving one every 7 seconds, a minute and a half in all)
  let r = run({ keep: true, end: 90, step: (t) => (t < 1 ? 40 : t > 45 && t < 47 ? 30 : 2), life: (t) => F(t / 7) }); C.ok(r.gave == null && !r.again, `a page held up while people arrive: ${JSON.stringify(r)}`);
  r = run({ end: 60, step: (t) => (t < 1 ? 40 : 2) }); C.ok(r.gave == null || r.gave > 60, `a page held up for 40s on the loading screen gave up at once: ${JSON.stringify(r)}`);
  r = run({ keep: true, end: 200, life: (t) => F(t * 3) }); C.ok(r.gave == null && !r.again, `a slow line, all of them landing at the end: ${JSON.stringify(r)}`);
  r = run({ keep: true, end: 200, busy: () => 1 }); C.ok(r.gave == null && !r.again, `all down, still being unpacked: ${JSON.stringify(r)}`);
  // nothing coming at all
  r = run({ keep: true, end: 130 }); C.ok(r.gave == null && r.again >= 4, `a download that's stopped dead is asked for again: ${JSON.stringify(r)}`);
  r = run({ end: 200 }); C.ok(r.gave > 24 && r.gave < 28, `the loading screen with nothing coming: ${JSON.stringify(r)}`);
  r = run({ end: 200, life: (t) => F(t * 3) }); C.ok(r.gave > 58 && r.gave < 63, `the loading screen on a slow line, a minute: ${JSON.stringify(r)}`);
  return C.fails;
}
