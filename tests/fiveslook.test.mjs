// KICK ABOUT'S LOOK, COUNTED (js/fives/view.js, js/levels/cage.js): a real match, twelve on, an upright phone and a wide screen. The triangles and draws of
// play, a goal, what comes after it and full time; the ball bulges the net and the net comes back (memory.js once let go of the net's points, and the first goal
// stopped the picture); nobody's there twice; what's hidden for a match is put back. SHOTS=dir keeps pictures. Nobody's body fits by luck: a lighter one's on everybody
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const SIZES = [[390, 844, true, 500000], [1280, 720, false, 620000]], ONLY = process.env.SIZE;      // (the limit's a phone's; a computer's posed close-ups have a bit more)
export default async function () {
  const C = checker('fiveslook'), b = await launch();
  try {
    for (const [W, H, mobile, most] of SIZES) { if (ONLY && ONLY !== `${W}x${H}`) continue; const p = await newPage(b, { width: W, height: H, mobile }), at = `${W}x${H}: `;
      await startGame(p, { place: 'cage', mode: 'fives' }); await p.waitForFunction(() => RS.director.fives && RS.director.fives.state === 'pick', null, { timeout: 30000 }); await p.evaluate(() => { const f = RS.director.fives; f.draw(); f.act('kick'); }); await p.waitForFunction(() => RS.director.fives.state === 'match', null, { timeout: 45000 });
      const r = await p.evaluate(async () => {
        const f = RS.director.fives, m = f.match, v = f.view, R = RS.renderer, I = R.info, L = (await import('./js/fives/sim.js')).PITCH.L, out = { seen: {}, step: 0 }; R.setAnimationLoop(null); I.autoReset = false; const cage = f.cage;
        const go = async (n, tag) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); if (i % 10 === 9) { I.reset(); R.render(RS.scene, f.cam); const s = out.seen[tag] = out.seen[tag] || { tris: 0, draws: 0 }; s.tris = Math.max(s.tris, I.render.triangles); s.draws = Math.max(s.draws, I.render.calls); await new Promise(q => setTimeout(q, 0)); } } };
        await go(120, 'kick-off'); for (let i = 0; i < 200 && m.phase !== 'play'; i++) RS.sim(1 / 30, 1 / 30); await go(180, 'play');
        const ids = [...m.men.map(q => q.id), ...(v.fans ? v.fans.ids || [] : [])]; out.men = m.men.length; out.twice = ids.length - new Set(ids).size; out.bare = v.bodies.filter(o => !o || !o.ready).length;
        const net = () => { let o = null; RS.scene.traverse(q => { if (q.name === 'cage nets') o = q; }); const P = o.geometry.attributes.position.array; let z = 0; if (!P) return -1; for (let i = 2; i < P.length; i += 3) z = Math.min(z, P[i]); return z; };
        // (the crowd close to: whoever's drawn in full is left out of their block, one for one, wherever the camera's been, and nobody's left out once it's gone)
        const G = [], N = []; RS.scene.traverse(q => { if (q.name === 'cage fans') (q.geometry.sat !== undefined && q.geometry.boundingBox && q.geometry.legs ? G : N).push(q.geometry); }); const cam = f.cam.clone(), look = (x, y, z, X, Y, Z) => { cam.position.set(x, y, z); cam.lookAt(X, Y, Z); cam.updateMatrixWorld(true); cage.see(cam, true); let hid = 0, full = 0; for (const g of G) { const a = g.attributes.aO.array; for (let i = 0; i < a.length; i += 4) if (a[i] >= 100) hid++; } for (const g of N) full += g.instanceCount; return [hid, full]; };
        out.crowd = [look(26.5, 2.2, 8, 32, 1.5, 0), look(-23, 2, 8.2, -29, 1.1, 8.2), look(26.5, 2.2, -28, 33, 1.5, -20), look(0, 9, 0, 0, 0, 1)]; cage.see(f.cam, true);
        const rest = net(); m.phase = 'play'; m.calm = 0; const k = m.men.find(q => q.side === 1 && q.keeper); k.x = 5; k.z = -L + 6; for (const q of m.men) if (q !== k && Math.abs(q.x) < 2.5 && q.z < -10) q.x += 5; Object.assign(m.ball, { owner: -1, x: 0.4, y: 0.6, z: -L + 5, vx: 0, vy: 2, vz: -24 }); m.last = 2; let deep = rest; for (let i = 0; i < 3; i++) { await go(10, 'goal'); deep = Math.min(deep, net()); } out.goal = m.score.join('-'); out.bulge = +(rest - deep).toFixed(2); await go(330, 'after a goal'); out.back = +Math.abs(net() - rest).toFixed(2);
        // (how long a step of the match takes: a hundred at a time, the middle one)
        const T = []; for (let j = 0; j < 9; j++) { const t0 = performance.now(); for (let i = 0; i < 100; i++) { if (m.phase === 'full') break; m.step(); } T.push((performance.now() - t0) / 100); } out.step = +T.sort((x, y) => x - y)[4].toFixed(3);
        m.over(0); await go(150, 'full time'); return out; });
      for (const [k, s] of Object.entries(r.seen)) { C.ok(s.tris < most, `${at}${k}: ${s.tris} triangles (limit ${most})`); C.ok(s.draws < 90, `${at}${k}: ${s.draws} draws`); }
      C.ok(r.men === 12 && r.twice === 0 && r.bare === 0, `${at}${r.men} on, ${r.twice} there twice, ${r.bare} with no body`); C.ok(r.crowd.every(q => q[0] === q[1]) && r.crowd[0][0] > 10 && r.crowd[3][0] === 0, `${at}the crowd close to, left out and drawn: ${JSON.stringify(r.crowd)}`); C.ok(r.goal !== '0-0', at + 'no goal'); C.ok(r.bulge > 0.1 && r.bulge < 0.7, `${at}the net went back ${r.bulge} m`); C.ok(r.back < 0.08, `${at}the net's still ${r.back} m out`); C.ok(r.step < 1, `${at}a step of the match takes ${r.step} ms`); C.ok(!p.errors.length, at + 'page errors: ' + p.errors.slice(0, 3).join(' | '));
      console.log(`  ${at}${Object.entries(r.seen).map(([k, s]) => `${k} ${Math.round(s.tris / 1000)}k/${s.draws}`).join(', ')}; the net ${r.bulge} m and back to ${r.back}; a step ${r.step} ms`); await p.context().close(); }
  } finally { await b.close(); }
  return C.fails;
}
