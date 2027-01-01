// KICK ABOUT, how they move (docs/kickabout/moves.md): real recorded movement, feet that stay where they're put, the boot at the ball as it goes and a keeper's hands at it as it gets there
//   match   everybody on, SECS of a real match on an upright phone: feet that are down don't slide, boots meet the ball, everybody's got the recordings
//   saves   a keeper sent six ways: low, middle and high, both sides
// SECS=14 PRINT=1
import { launch, newPage, startGame, checker } from './lib/game.mjs'; import { watch, sums } from './lib/fivesmoves.mjs';
export default async function () {
  const C = checker('fivesmoves'), b = await launch(), SECS = +(process.env.SECS || 14);
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'cage', mode: 'fives' }); await p.waitForFunction(() => RS.director.fives && RS.director.fives.state === 'pick', null, { timeout: 60000 });
    await p.evaluate(() => RS.director.fives.act('kick')); await p.waitForFunction(() => RS.director.fives.state === 'match' && RS.director.fives.match.phase === 'play', null, { timeout: 60000 }); await p.evaluate(watch);
    for (let s = 0; s < SECS; s += 1) await p.evaluate(() => { for (let i = 0; i < 60; i++) K.go(1 / 60); }); const R = await p.evaluate(sums), cm = x => (x * 100).toFixed(2), real = await p.evaluate(() => RS.director.fives.view.bodies.filter(o => o && o.g.lk && o.g.ci >= 0).length);
    C.ok(real === R.n, `only ${real} of ${R.n} are moving off the recordings (assets/fives/moves.bin)`);
    C.ok(R.near[3] > 1500, `hardly a foot on the grass: ${R.near[3]}`); C.ok(R.near[0] < 0.003, `feet near the grass slide ${cm(R.near[0])} cm a frame (limit 0.3; it was 0.8 before the recordings)`);
    C.ok(R.held[0] < 0.0005, `feet that are down slide ${cm(R.held[0])} cm a frame (limit 0.05)`); C.ok(R.held[1] < 0.005, `one foot in a hundred that's down slides over ${cm(R.held[1])} cm (limit 0.5)`);
    const far = R.gaps.filter(g => g > 0.05); C.ok(far.length <= R.gaps.length * 0.15, `boots off the ball as it went, cm: ${R.gaps.map(cm).join(' ')} (no more than one in seven over 5)`);
    // the keeper: by himself, the match held still
    const S = await p.evaluate(() => { const f = RS.director.fives, v = f.view, m = f.match, T = RS.THREE, o = v.bodies[0], w = m.men[0], out = []; const ask = [[1.4, 0.25, 1], [-1.4, 0.3, 2], [1.4, 0.9, 1], [-1.5, 0.95, 2], [1.2, 1.55, 1], [-1.3, 1.5, 2]]; if (v.replaying) { out.replay = 1; v.skipReplay(); for (let i = 0; i < 60 && v.replaying; i++) v.update(1 / 60, m, -1); } m.phase = 'play'; m.ball.owner = -1; for (const [x, y, n] of ask) {
      Object.assign(w, { act: 'run', t: 1, x: 0, z: 18, vx: 0, vz: 0, face: Math.PI, save: null, strike: null, touch: null, out: 0, stun: 0, sig: 0 }); o.fresh(); const B = m.ball; B.x = x; B.y = y; let hop = 0, gap = 9, low = 9, was = [];
      for (let k = 0; k < 130; k++) { const left = 0.7 - k / 60; B.z = 18 - 14 * Math.max(0, left); w.t += 1 / 60; if (left <= 0.35 && left > -0.24) { w.save = { in: left, x, y, z: 18, hands: n, end: 'parry' }; if (w.act !== 'dive') Object.assign(w, { act: 'dive', t: 0, dt: 0.35, dx: Math.sign(x), vx: x / 0.35 }); } else w.save = null; if (w.act === 'dive') { w.x += w.vx / 60; if (w.t > 0.35) w.vx *= 0.85; if (w.t > 1) { w.act = 'run'; w.t = 0; } }
        v.update(1 / 60, m, -1); const P = ['lArmL', 'lArmR'].map(q => o.r.grip(q, new T.Vector3()).clone()); if (Math.abs(left) < 0.008) gap = Math.min(...P.map(h => Math.hypot(h.x - x, h.y - y, h.z - 18))) - 0.11; low = Math.min(low, P[0].y, P[1].y); const q = o.r.parts.pelvis.body.position; was.push([q.x, q.y, q.z]); if (was.length > 3) { was.shift(); hop = Math.max(hop, Math.hypot(...[0, 1, 2].map(u => was[2][u] - 2 * was[1][u] + was[0][u]))); } }
      out.push({ x, y, gap: Math.max(0, gap), hop, low }); } return Object.assign(out, { still: v.replaying }); });
    for (const s of S) { C.ok(s.gap < 0.06, `a save ${s.x} across and ${s.y} up: his hand's ${cm(s.gap)} cm off the ball (limit 6)`); C.ok(s.hop < 0.3, `a save ${s.x} across and ${s.y} up: his hips jump ${s.hop.toFixed(2)} m in a frame (limit 0.3)`); C.ok(s.low > -0.03, `a save ${s.x} across and ${s.y} up: a hand ${cm(s.low)} cm under the grass`); }
    console.log(`  ${SECS} s: held ${cm(R.held[0])} cm a frame (99 in 100 under ${cm(R.held[1])}), near the grass ${cm(R.near[0])}; ${R.gaps.length} strikes, cm off: ${R.gaps.map(cm).join(' ')}; ${R.far.length} more the match gave to somebody over 0.7 m away, cm off: ${R.far.map(cm).join(' ')}; everybody ${R.cost[0].toFixed(2)} ms a frame\n  saves, hand off the ball: ${S.map(s => cm(s.gap)).join(' ')}; hips' sharpest ${S.map(s => s.hop.toFixed(2)).join(' ')}`); if (process.env.PRINT) for (const s of R.say) console.log('  ' + s);
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); } return C.fails;
}
