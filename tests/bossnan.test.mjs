// The garden's boss fight, its first twenty seconds (2.31.547): somebody shuffling dead sideways. A rounding hair made "how
// much of this is sideways" a shade over 1, js/gait.js took the square root of what was left of it, and the whole body was
// Not A Number for good: gone from the screen, and the next thing it said threw. Every time, four seconds in
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bossnan'), b = await launch();
  try {
    const p = await newPage(b, { width: 320, height: 200 });
    await startGame(p, { place: 'garden', mode: 'boss' });
    const r = await p.evaluate(() => { RS.renderer.setAnimationLoop(null);
      for (let i = 0; i < 20; i++) { try { RS.sim(1, 1 / 30); } catch (e) { return { s: i, threw: String(e).slice(0, 160) }; }
        const bad = []; RS.scene.traverse(o => { if (!isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.x + o.quaternion.w)) bad.push(o.name || o.type); }); if (bad.length) return { s: i, bad: bad.slice(0, 6) }; }
      return null; });
    C.ok(!r, `a body isn't a number any more: ${JSON.stringify(r)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
