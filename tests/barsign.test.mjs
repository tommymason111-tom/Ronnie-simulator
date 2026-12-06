// A SPEECH BUBBLE IN FRONT OF A BAR SIGN (Run the Pub, a phone held upright): someone says a long line from every spot in
// front of the bar, right under / behind the GUINNESS TAP label and the others. It used to move or shrink clear of the
// signs; since 2.31.262 (the owner's call) a bubble never moves for anything: it shows at its own spot over the speaker's
// head (its bottom about its own height over their hair), drawn over the sign behind them, never hidden for it.
// SHOTS=dir keeps a screenshot of the worst spot.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('barsign'), b = await launch(), shots = process.env.SHOTS || '';
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'runpub1' });
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30); });
    const res = await p.evaluate(async () => {
      const c = RS.cast.find(c => c.bubble && c.rag && c.showLine && !c.netDriven), out = { signs: 0, tries: 0, hits: [], shown: 0, bad: [] };
      if (!c) return { err: 'no cast member with a bubble' };
      const hit = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 3;
      const spots = []; for (let x = 0.8; x <= 2.6; x += 0.2) for (let z = -7.6; z <= -4.0; z += 0.2) spots.push([+x.toFixed(1), +z.toFixed(1)]);
      for (const [x, z] of spots) {
        c.rag.placeAt(x, z, Math.PI / 2); c.showLine('Ronnie, put the pie down. PUT. IT. DOWN. I am not asking twice, big man.', 5, 0);
        RS.sim(0.5, 1 / 30); out.tries++;
        const n = RS.notes(), signs = n.filter(r => r.k === 'sign'), sp = n.filter(r => r.k.startsWith('speech'));
        out.signs = Math.max(out.signs, signs.length); out.shown += sp.length;
        const me = sp.find(n => n.k === 'speech ' + c.id), u = c.bubble.userData;
        if (u.seen && u.seeK > 0.99 && !me) out.bad.push(`${x},${z}: in sight, the bubble didn't show (opacity ${c.bubble.material.opacity.toFixed(2)})`);
        if (me) { const t = c.headTop(new RS.THREE.Vector3()).project(RS.player.camera), hy = (1 - t.y) / 2 * innerHeight, hx = (t.x + 1) / 2 * innerWidth, bh = me.y1 - me.y0, gap = hy - me.y1;
          if (gap < 0.6 * bh || gap > 1.3 * bh || Math.abs((me.x0 + me.x1) / 2 - hx) > 0.1 * (me.x1 - me.x0)) out.bad.push(`${x},${z}: the bubble isn't at its spot over the speaker (${Math.round(gap)}px over the head, box ${Math.round(bh)}px tall)`); }
        for (const s of sp) for (const g of signs) if (hit(s, g)) out.hits.push(`${x},${z}: ${s.k} on a sign (${Math.round(s.x0)},${Math.round(s.y0)},${Math.round(s.x1)},${Math.round(s.y1)} / ${Math.round(g.x0)},${Math.round(g.y0)},${Math.round(g.x1)},${Math.round(g.y1)})`);
      }
      return out;
    });
    C.ok(!res.err, 'setup: ' + res.err);
    if (!res.err) {
      console.log(`  ${res.tries} spots, ${res.signs} signs in view at most, ${res.shown} bubbles shown, ${res.hits.length} drawn over a sign (fine), ${res.bad.length} not at their spot`);
      C.ok(res.signs > 0, 'no bar sign in view: the test is not testing anything');
      C.ok(res.hits.length > 0, 'no bubble in front of a sign: the test is not testing anything');
      for (const m of res.bad.slice(0, 5)) C.ok(false, 'a speech bubble in front of a bar sign: ' + m);
    }
    if (shots) await p.screenshot({ path: `${shots}/barsign.png` }).catch(() => {});
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
