// THE LAST GAME'S SQUAD GOES WITH IT (2026-12-25). Changing the game without leaving the place (the READY card, PLAY AGAIN) keeps the one director: free roam's
// spots, which know who's on each, were left on it, and kept the whole squad, bodies and all (~27MB), through every game after. So: one place, one game after
// another, and once each has been swept up nobody of an earlier game's squad is still held by anything (WeakRefs).
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const GAMES = ['roam', 'everyone', 'roam', 'snd'], LEFT = 1;      // (LEFT: the physics' own note of the last body it took out (cannon-es removeBodyEvent) keeps one of them, ~2MB)
export default async function () {
  const C = checker('castgone'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: GAMES[0] }); const cdp = await p.context().newCDPSession(p), said = [];
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); window.__was = []; window.__note = (md) => { for (const c of RS.director.cast.slice(1)) __was.push([md, c.id, new WeakRef(c), new WeakRef(c.rag)]); return RS.director.cast.length - 1; }; });
    for (let i = 0; i < GAMES.length; i++) {
      if (i) await p.evaluate((md) => { RS.newGame(md); }, GAMES[i]);
      for (let k = 0; k < 40; k++) { const up = await p.evaluate(() => { RS.sim(1 / 30); return RS.director.cast.slice(1).every(c => c.rag && c.rag.mesh) && !(RS.director.late && RS.director.late.left.length); }); if (up && k > 8) break; await new Promise(r => setTimeout(r, 250)); }
      const n = await p.evaluate((md) => window.__note(md), GAMES[i] + ' ' + i); let left = [];
      if (i) { await p.evaluate(() => RS.renderer.renderLists.dispose());      // (three.js keeps what the last frame drew till the next one, and nothing's drawn here)
        for (let k = 0; k < 6; k++) { await cdp.send('HeapProfiler.collectGarbage'); await new Promise(r => setTimeout(r, 400)); left = await p.evaluate((now) => __was.filter(([md, , c, r]) => md !== now && (c.deref() || r.deref())).map(([md, id]) => md.split(' ')[0] + "'s " + id), GAMES[i] + ' ' + i); if (left.length <= LEFT) break; await p.evaluate(() => RS.sim(1 / 30)); }
        C.ok(left.length <= LEFT, `in ${GAMES[i]}, ${left.length} of the games before it are still held: ${left.slice(0, 6).join(', ')}`); }
      said.push(`${GAMES[i]} ${n}${i ? ' (' + left.length + ' held over)' : ''}`);
    }
    console.log('  castgone squads: ' + said.join(', ')); C.ok(await p.evaluate(() => __was.length) >= 12, 'hardly anybody was in the squads: nothing tried');
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
