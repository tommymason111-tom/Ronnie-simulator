// FOLIAGE NEVER THROUGH A WALL: every hedge, bush, topiary and tree crown (room.foliage, recorded by outdoor.js) is
// either all indoors (a pot plant) or all outdoors, leaf cards' reach included. A hedge in the car park once poked
// half a metre into the men's toilets. PLACES=pub,garden
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('foliagewalls'), b = await launch();
  try {
    for (const place of (process.env.PLACES || 'pub,garden').split(',')) {
      const p = await newPage(b);
      await startGame(p, { place, mode: 'roam' });
      const r = await p.evaluate(() => {
        const R = RS.room, F = R.foliage || [], bad = [], E = 0.12;      // (cards reach ~12cm past a piece's footprint)
        for (const [x0, z0, x1, z1] of F) {
          let inn = 0, out = 0;
          for (let x = x0 - E; x <= x1 + E + 1e-6; x += Math.min(0.15, (x1 - x0 + 2 * E) / 2)) for (let z = z0 - E; z <= z1 + E + 1e-6; z += Math.min(0.15, (z1 - z0 + 2 * E) / 2)) (R.indoors(x, z) ? inn++ : out++);
          if (inn && out) bad.push([x0, z0, x1, z1].map(v => +v.toFixed(2)));
        }
        return { n: F.length, bad };
      });
      console.log(`  ${place}: ${r.n} foliage pieces, ${r.bad.length} through a wall`);
      C.ok(r.n > 10, `${place}: no foliage recorded (${r.n})`);
      C.ok(!r.bad.length, `${place}: foliage poking through a wall (x0, z0, x1, z1): ${JSON.stringify(r.bad.slice(0, 6))}`);
      C.ok(!p.errors.length, `${place}: errors: ` + p.errors.slice(0, 3).join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
