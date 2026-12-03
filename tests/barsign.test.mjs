// A SPEECH BUBBLE NEVER SITS ON A BAR SIGN (Run the Pub, a phone held upright): someone says a long line from every spot
// in front of the bar, right under / behind the GUINNESS TAP label and the others; the bubble moves or shrinks clear of the signs.
// SHOTS=dir keeps a screenshot of the worst spot.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('barsign'), b = await launch(), shots = process.env.SHOTS || '';
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'runpub1' });
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30); });
    const res = await p.evaluate(async () => {
      const c = RS.cast.find(c => c.bubble && c.rag && c.showLine && !c.netDriven), out = { signs: 0, tries: 0, hits: [], shown: 0 };
      if (!c) return { err: 'no cast member with a bubble' };
      const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 3;
      const spots = []; for (let x = 0.8; x <= 2.6; x += 0.2) for (let z = -7.6; z <= -4.0; z += 0.2) spots.push([+x.toFixed(1), +z.toFixed(1)]);
      for (const [x, z] of spots) {
        c.rag.placeAt(x, z, Math.PI / 2); c.showLine('Ronnie, put the pie down. PUT. IT. DOWN. I am not asking twice, big man.', 5, 0);
        RS.sim(0.15, 1 / 30); out.tries++;
        const n = RS.notes(), signs = n.filter(r => r.k === 'sign'), sp = n.filter(r => r.k.startsWith('speech'));
        out.signs = Math.max(out.signs, signs.length); out.shown += sp.length;
        for (const s of sp) for (const g of signs) if (hit(s, g)) out.hits.push(`${x},${z}: ${s.k} on a sign (${Math.round(s.x0)},${Math.round(s.y0)},${Math.round(s.x1)},${Math.round(s.y1)} / ${Math.round(g.x0)},${Math.round(g.y0)},${Math.round(g.x1)},${Math.round(g.y1)})`);
      }
      return out;
    });
    C.ok(!res.err, 'setup: ' + res.err);
    if (!res.err) {
      console.log(`  ${res.tries} spots, ${res.signs} signs in view at most, ${res.shown} bubbles shown, overlaps ${res.hits.length}`);
      C.ok(res.signs > 0, 'no bar sign in view: the test is not testing anything');
      for (const h of res.hits) C.ok(false, 'a speech bubble sits on a bar sign ' + h);
    }
    if (shots) await p.screenshot({ path: `${shots}/barsign.png` }).catch(() => {});
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
