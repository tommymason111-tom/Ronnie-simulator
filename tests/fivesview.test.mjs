// 5-A-SIDE'S VIEW (js/fives/view.js, anim.js, bits.js, crowd.js): a match played by itself on an upright phone, and nothing's announced that isn't there to see: scran on the
// pitch and in the hand (at the mouth), Lewis's dogs with the ball, BIG HEADS, a crate and a pie for each one sent off. Feet that are down stay where they are, nobody's anywhere
// that isn't a number, and it's all let go of after. The files it's drawn from (assets/fives) are whole. PRINT=1 says what it counted
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/fives');
export default async function () {
  const C = checker('fivesview');
  // everybody has their match body, their crowd body and their ref: right mark, right sizes, no point of them metres away
  const ids = fs.readdirSync(DIR).filter(f => f.endsWith('.lod')).map(f => f.slice(0, -4)); C.ok(ids.length === 16, 'bodies for the match: ' + ids.length + ' of 16');
  for (const id of ids) for (const e of ['fan', 'ref']) { const f = path.join(DIR, id + '.' + e); if (!fs.existsSync(f)) { C.ok(false, `no ${id}.${e}`); continue; } const b = fs.readFileSync(f), h = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 32)), pad = (n) => (n + 3) & ~3;
    C.ok(h[0] === 0x4e414635 && h[1] === 2 && h[7] > 0 && b.length === 64 + pad(h[4]) + pad(h[5]) + h[6], `${id}.${e} isn't whole`); C.ok(h[3] / 3 < (e === 'ref' ? 15000 : 14000), `${id}.${e}: ${h[3] / 3} triangles`); }
  const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true }), F = (f, a) => p.evaluate(f, a), till = (f, t = 45000) => p.waitForFunction(f, null, { timeout: t, polling: 30 }).then(() => true, () => false);
  try {
    await startGame(p, { place: 'cage', mode: 'fives' }); await till(() => RS.director.fives && RS.director.fives.state === 'pick'); await F(() => RS.director.fives.act('kick')); C.ok(await till(() => RS.director.fives.state === 'match'), 'it never kicked off');
    // moved on by hand from here, thirty a second, each frame looked at
    const r = await F(async () => {
      RS.renderer.setAnimationLoop(null); await new Promise(r => setTimeout(r, 60)); const f = RS.director.fives, m = f.match, v = f.view, bad = {}, n = { scran: 0, eat: 0, dogs: 0, ball: 0, heads: 0, bin: 0, early: 0, steps: 0, feet: 0 }, V = v.root.position.clone(), H = V.clone(), no = (k, s) => { if (!bad[k]) bad[k] = m.t.toFixed(1) + ' ' + s; }, say = m.say; let slip = 0;
      m.say = function (k, o) { if (!v.bits && (k === 'scran' || (k === 'daft' && /dogs|heads/.test(o.what)))) { n.early++; no('early', k + ' announced before it could be drawn'); } return say.call(this, k, o); };
      const foot = v.bodies.map(() => [null, null]), step = () => { RS.director.update(1 / 30); n.steps++; const B = v.bits;
        for (const o of v.bodies) { if (!o || !o.ready) continue; const q = o.r.parts.pelvis.body.position, w = m.men[o.slot]; if (![q.x, q.y, q.z, o.yaw, o.r.bob].every(Number.isFinite)) no('nan', w.id + ' isn\'t anywhere: ' + w.act); if (q.y < 0 || q.y > 3.4) no('height', w.id + ' at ' + q.y.toFixed(2) + ' ' + w.act);
          // (a foot that's down, somebody running or standing: how far it goes in a frame)
          for (const i of [0, 1]) { const g = o.g.feet[i], d = o.r.parts['lLeg' + (i ? 'R' : 'L')], L = d && d.def, was = foot[o.slot][i]; if (!L) continue; const Q = d.body.quaternion, down = !o.clip && !o.emoting && o.k >= 1 && g.stance && w.act === 'run' && !(w.sig > 0); if (!down) { foot[o.slot][i] = null; continue; } V.copy(L.b).sub(L.center).applyQuaternion(H.set(0, 0, 0) && o.fk[0].q.clone().set(Q.x, Q.y, Q.z, Q.w)).add(H.set(d.body.position.x, d.body.position.y, d.body.position.z)); if (was && was.n > 1) { const e = Math.hypot(V.x - was.x, V.z - was.z); n.feet++; if (e > 0.06) slip++; } foot[o.slot][i] = { x: V.x, z: V.z, n: was ? was.n + 1 : 1 }; } }
        if (!B || v.replaying) { binT = 0; return; } const s = m.scr; if (s) { n.scran++; const o = B.food[s.kind].all[3]; if (!o.visible || (s.t > 1 && Math.hypot(o.position.x - s.x, o.position.z - s.z) > 0.2)) no('scran', s.kind + ' on the pitch isn\'t drawn there'); }
        for (const w of m.men) { const o = v.bodies[w.slot]; if (w.act === 'eat' && o.at > 0.05 && o.at < 0.5) { const h = B.hand[w.slot]; n.eat++; if (!h || !h.visible) no('eat', w.id + ' eats nothing: ' + w.sc); else if (o.at > 0.34 && o.at < 0.46) { const q = o.r.parts.head.body.position, e = h.getWorldPosition(V).distanceTo(H.set(q.x, q.y, q.z)); if (e > 0.34) no('mouth', w.id + '\'s ' + w.sc + ' is ' + e.toFixed(2) + ' m from their head'); } } }
        const g = m.dog; if (g) { n.dogs++; const D = B.dogs; if (!D[0].m.visible || !D[1].m.visible || Math.hypot(D[0].x - g.x, D[0].z - g.z) > 0.05) no('dogs', 'the dogs are on and aren\'t drawn'); if (m.ball.owner === -2) n.ball++; } else if (B.dogs[0].m.visible) no('dogs', 'they\'ve gone home and they\'re still drawn');
        if (m.odd && m.odd.what === 'heads' && m.odd.t > 1 && m.odd.t < 12.5) { n.heads++; if (B.hk < 1.9) no('heads', 'BIG HEADS and they aren\'t: ' + B.hk); }
        const out = m.men.filter(w => w.out > 0 && !w.fetch); if (out.length) { n.bin++; if (binT++ > 4) { if (B.crates.count !== out.length) no('crate', out.length + ' sent off, ' + B.crates.count + ' crates'); for (const w of out) if (!B.hand[w.slot]) no('pie', w.id + ' has no pie'); for (const a of out) for (const c of out) if (a.slot < c.slot && Math.hypot(v.bodies[a.slot].x - v.bodies[c.slot].x, v.bodies[a.slot].z - v.bodies[c.slot].z) < 0.6) no('seat', a.id + ' and ' + c.id + ' in one seat'); } } else binT = 0; };
      let binT = 0, sent = false, t0 = performance.now(); m.scrT = m.dogT = m.oddT = 0.5; for (; !v.bits && performance.now() - t0 < 60000;) { m.clock = Math.min(m.clock, 20); step(); await new Promise(r => setTimeout(r, 24)); } const at = v.bits ? +m.t.toFixed(1) : -1, took = Math.round(performance.now() - t0); t0 = performance.now();      // (what loads does it in real seconds: the match kept near the start till it has)
     
      m.odd = null; for (let i = 0; i < 2100 && performance.now() - t0 < 50000; i++) { if (m.phase === 'play') { m.scrT = Math.min(m.scrT, 1); if (i > 900) m.dogT = Math.min(m.dogT, 2); if (i > 300 && !sent) { sent = true; m.men[2].out = m.men[3].out = 11; if (m.ball.owner === 2 || m.ball.owner === 3) m.ball.owner = -1; } if (i > 60 && i < 100 && !m.odd) { m.odd = { what: 'heads', t: 14 }; } } if (m.phase === 'full') break; step(); if (i % 40 === 0) await new Promise(r => setTimeout(r, 0)); }
      m.say = say; const root = v.root, geo = RS.renderer.info.memory.geometries, big = v.bodies.some(o => o && o.r.hideHead); f.endMatch(); return { bad, n, at, took, slip, geo, gone: !root.parent && !v.root.children.length, big, after: RS.renderer.info.memory.geometries, t: Math.round(performance.now() - t0) };
    });
    if (process.env.PRINT) console.log('  ' + JSON.stringify(r)); for (const k in r.bad) C.ok(false, r.bad[k]);
    console.log(`  the scran and the dogs there ${r.took} ms after the match began, at ${r.at} s of it`); C.ok(r.at > 0, 'the scran and the dogs were never ready to be drawn, in a minute'); for (const k of ['scran', 'eat', 'dogs', 'ball', 'heads', 'bin']) C.ok(r.n[k] > 0, `never saw any: ${k} (${JSON.stringify(r.n)})`);
    C.ok(r.slip <= r.n.feet * 0.01, `feet slide: ${r.slip} of ${r.n.feet} frames with a foot down`); C.ok(r.gone, 'its things are still in the place after'); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
