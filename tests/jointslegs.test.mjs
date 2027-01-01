// NOBODY'S KNEES, ANKLES, FINGERS OR THUMBS BEND IN A WAY REAL ONES DON'T (js/jointrules.js, js/fingerrules.js; docs/modes/joints.md; the owner, 30 Dec
// 2026: "they shouldn't be able to bend backwards in unnatural ways... a normal thing across all of the people in the game"). Three people, played
// through a few moves in the game's own page by the studio's recorder (tools/studio/everybody.*.js: every joint's turn, 30 pictures a second), then
// measured here from the turns alone, not from the rules' own sums:
//   - the knee points where its hip does, 45 degrees either way at most (it fell out sideways and under in a kick);
//   - the ankle bends up 25 degrees at most (47 in a crouch, the foot flat on the floor);
//   - a finger's middle and end joints never go back past straight, its knuckle never past a right angle, never far to one side;
//   - a thumb keeps inside what its base, knuckle and end do (100 degrees and more round a kebab).
// A fault is one of those 3 degrees past its limit (tools/rig/limits.json) for a tenth of a second. There were 46; now there are none. MOST only goes down.
// WHO=tommy,harry MOVES=crouch,five:kick: others. V=1: each fault. On a phone's screen, headless; the numbers are simulated.
import fs from 'fs'; import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
const MOST = 0, WHO = (process.env.WHO || 'connor,tommy,harry').split(','), MOVES = process.env.MOVES || 'stand,crouch,crouchwalk,five:kick,five:pass,hold:kebab,hold:pint,hold:taco,emote:finger';
const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/rig/limits.json'), 'utf8')), D = 180 / Math.PI, DIG = ['thumb', 'index', 'middle', 'ring', 'little'];
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map(x => x / l); }, mul = (a, k) => a.map(x => x * k), add = (a, b) => a.map((x, i) => x + b[i]);
const turn = (q, v) => { const [x, y, z, w] = q, t = mul(cross([x, y, z], v), 2); return add(add(v, mul(t, w)), cross([x, y, z], t)); }, back = (q, v) => turn([-q[0], -q[1], -q[2], q[3]], v), bend = (u, v, ax) => Math.atan2(dot(cross(u, v), ax), dot(u, v)) * D;

// every joint this looks at, one picture: { joint: degrees }
function measure(G, q) {
  const o = {}, R = (n) => q[n], hips = R(0);
  for (const [S, u, l, f] of [['L', 7, 8, 13], ['R', 9, 10, 14]]) { const hip = G.parts['uLeg' + S].a, knee = G.parts['lLeg' + S].a, ank = G.foot[S].ankle, t = turn(R(u), sub(knee, hip)), s = turn(R(l), sub(ank, knee)), n = unit(add(t, s)), off = sub(t, mul(n, dot(t, n)));
    // (the front of a leg that runs that way from the hips: a standing leg's, carried round with it by the shortest turn from straight down)
    const v = back(hips, n), ax = cross([0, -1, 0], v), c = -v[1], fr = turn(hips, add(add([0, 0, 1], cross(ax, [0, 0, 1])), mul(cross(ax, cross(ax, [0, 0, 1])), 1 / Math.max(1e-3, 1 + c)))), sd = cross(fr, n);
    if (Math.acos(Math.min(1, dot(unit(t), unit(s)))) * D > 30) o['knee ' + S] = Math.atan2(dot(off, sd), dot(off, fr)) * D;
    const up = (r, w) => Math.asin(Math.max(-1, Math.min(1, dot(turn(r, [0, 0, 1]), mul(unit(w), -1))))) * D; o['ankle ' + S] = up(R(f), s); }
  for (const [S, hand, at] of [['L', 11, 17], ['R', 12, 32]]) { const H = G.hand[S], al = unit(H.along), pa = unit(sub(H.palm, mul(al, dot(H.palm, al)))), th = ((x) => (dot(x, H.across) < 0 ? mul(x, -1) : x))(cross(pa, al)), h = R(hand);
    DIG.forEach((d, k) => { const j = H[d], P = k ? [j.mcp, j.pip, j.dip, j.tip] : [j.cmc, j.mcp, j.ip, j.tip], s = [0, 1, 2].map(i => unit(sub(P[i + 1], P[i]))), fx = unit(j.fx), w = s.map((x, i) => turn(R(at + k * 3 + i), x)), ax = [0, 1].map(i => turn(R(at + k * 3 + i), fx)), v = back(h, w[0]), x = dot(v, al), y = dot(v, th), z = dot(v, pa), nm = d + ' ' + S;
      if (k) { o['knuckle ' + nm] = Math.atan2(z, x) * D; o['side ' + nm] = Math.asin(Math.max(-1, Math.min(1, y))) * D; o['middle ' + nm] = bend(w[0], w[1], ax[0]); o['end ' + nm] = bend(w[1], w[2], ax[1]); return; }
      if (Math.abs(bend(s[0], s[1], fx)) > 15) return;      // (nine of the hands have the thumb's knuckle in the wrong place in the model: those thumbs can't be measured, only looked at)
      const c = Math.cos(8 / D), n = Math.sin(8 / D), y8 = y * c - x * n, a = Math.acos(Math.max(-1, Math.min(1, x * c + y * n))) * D / Math.max(1e-9, Math.hypot(y8, z)); o['out ' + nm] = a * y8; o['across ' + nm] = a * z; o['tknuckle ' + nm] = bend(w[0], w[1], ax[0]); o['tend ' + nm] = bend(w[1], w[2], ax[1]); }); }
  return o;
}
const RANGE = { knee: [-45, 45], ankle: L.ankle.bend.max, knuckle: L.finger_knuckle.bend.max, side: L.finger_knuckle.side.max, middle: L.finger_middle.bend.max, end: L.finger_end.bend.max, out: L.thumb_base.out.max, across: L.thumb_base.across.max, tknuckle: L.thumb_knuckle.bend.max, tend: L.thumb_end.bend.max };
export default async function () {
  const C = checker('jointslegs'), b = await launch(), t0 = Date.now(), page = path.join(ROOT, 'tools/studio/');
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { try { sessionStorage.setItem('rs_rigall', '1'); } catch (e) {} }); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); window.JLIB = { emotes: await import('./js/emotes.js'), idles: await import('./js/idles.js'), grips: await import('./js/grips.js'), fives: await import('./js/fives/anim.js'), fdata: await import('./js/fives/data.js') }; });
    for (const f of ['everybody.page.js', 'everybody.clips.js']) { await p.evaluate(fs.readFileSync(page + f, 'utf8')); await p.evaluate(() => { JJ.lib = JLIB; }); } await p.evaluate(() => JJ.foods());
    const bad = []; let seen = 0;
    for (const who of WHO) { const r = await p.evaluate(async ([w, m]) => { const av = await JJ.make(w), g = JJ.geo(av), r = await JJ.play(av, m); av.dispose(); return { g, clips: r.clips, data: r.data, errs: r.errs }; }, [who, MOVES]);
      C.ok(!r.errs.length, `${who}: ${r.errs.slice(0, 2).join('; ')}`); const A = Buffer.from(r.data, 'base64'), at = (i, j) => { const o = (i * 188 + j * 4) * 2, q = [0, 2, 4, 6].map(k => A.readInt16LE(o + k)), l = Math.hypot(...q) || 1; return q.map(x => x / l); }; let mine = 0;
      for (const [clip, c] of Object.entries(r.clips)) { const run = {}, worst = {}; seen++;
        for (let i = c.at; i < c.at + c.n; i++) { const o = measure(r.g, Array.from({ length: 47 }, (_, j) => at(i, j))); for (const k in o) { const [lo, hi] = RANGE[k.split(' ')[0]], x = Math.max(lo - o[k], o[k] - hi); run[k] = x > 3 ? (run[k] || 0) + 1 : 0; if (run[k] >= 3) worst[k] = Math.max(worst[k] || 0, x); } }
        for (const k in worst) { bad.push(`${who}, ${clip}: ${k} ${worst[k].toFixed(0)} degrees past its limit`); mine++; } }
      console.log(`  ${who}: ${Object.keys(r.clips).length} moves (${Object.keys(r.clips).join(' ')}), ${mine} joints past their limits`); }
    if (process.env.V) for (const x of bad) console.log('    ' + x);
    C.ok(seen >= WHO.length * (process.env.MOVES ? 1 : MOVES.split(',').length), `only ${seen} moves were recorded`);
    C.ok(bad.length <= MOST, `${bad.length} joints bend further than a real one (${MOST} at most): ${bad.slice(0, 6).join('; ')}`); console.log(`  ${bad.length} in all, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } finally { await b.close(); }
  return C.fails;
}
