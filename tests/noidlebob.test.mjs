// NO IDLE BOBBING (owner, 2.31.239: "remove the weird idle bobbing that players do when looking at them"): a character
// standing still doesn't rise and fall, sway, shift their weight or fidget. Their head stays within 3 mm over 5 seconds.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('noidlebob'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true }); await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); RS.sim(1);
      const out = [];
      for (const c of RS.cast) {
        if (c.state !== 'idle' || c.down || c.speakT > 0) continue;
        const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], v = new RS.THREE.Vector3();
        for (let t = 0; t < 5; t += 1 / 30) { RS.sim(1 / 30); c.headPos(v); [v.x, v.y, v.z].forEach((x, i) => { lo[i] = Math.min(lo[i], x); hi[i] = Math.max(hi[i], x); }); }
        out.push({ id: c.id, state: c.state, mm: hi.map((h, i) => Math.round((h - lo[i]) * 1e4) / 10) });
      }
      return out;
    });
    console.log('  idle head travel (mm x,y,z):', JSON.stringify(r));
    C.ok(r.length > 0, 'no idle character to measure');
    for (const c of r) C.ok(Math.max(...c.mm) <= 3, `${c.id}: head moved ${c.mm.join('/')} mm while standing still (at most 3)`);
    await p.screenshot({ path: process.env.NOIDLEBOB_SHOT || '/tmp/claude-0/noidlebob.png' });
    C.ok(!p.errors.length, 'page errors: ' + p.errors.join('; '));
  } finally { await b.close(); }
  return C.fails;
}
