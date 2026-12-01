// The FPS / PING box never sits on the S&D health bar (both live bottom centre; a player's photo showed them on top of each other)
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('netstats'), b = await launch();
  try {
    for (const [w, h, mobile] of [[390, 844, true], [1280, 720, false]]) {
      const p = await newPage(b, { width: w, height: h, mobile });
      await startGame(p, { place: 'pub', mode: 'snd' });
      await p.waitForFunction(() => document.querySelector('#sd-hp.on'), null, { timeout: 120000 }).catch(() => {});
      await sleep(500);
      const r = await p.evaluate(() => {
        const s = document.getElementById('net-stats'); s.style.display = 'block';
        const a = s.getBoundingClientRect(), hp = document.getElementById('sd-hp'), c = hp && hp.getBoundingClientRect();
        return { hpOn: !!(hp && hp.classList.contains('on') && c.width), a: [a.left, a.top, a.right, a.bottom], c: c ? [c.left, c.top, c.right, c.bottom] : null };
      });
      C.ok(r.hpOn, `${w}x${h}: the S&D health bar never showed`);
      if (r.hpOn) { const [a, c] = [r.a, r.c]; C.ok(!(a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]), `${w}x${h}: FPS/PING box on the health bar ${JSON.stringify(r)}`); }
      C.ok(p.errors.length === 0, `${w}x${h} page errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.close();
    }
  } finally { await b.close(); }
  return C.fails;
}
