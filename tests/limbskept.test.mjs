// A BODY MADE A SECOND TIME IS THE SAME BODY, AND QUICKER (js/rig.js LIMB_KEPT): a round started again makes everybody's again, and the longest part of each (which bones move each point
// of the arms and legs) is kept from the first time. All sixteen made twice on one page, 390x844: every number of the skin the same, and the second from what was kept.
// PEOPLE=tommy,ben (only those)
import fs from 'fs'; import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
export default async function () {
  const C = checker('limbskept'), b = await launch(), all = fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), who = process.env.PEOPLE ? process.env.PEOPLE.split(',') : all;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const out = await p.evaluate(async (people) => { RS.renderer.setAnimationLoop(null); const { limbStats } = await import('./js/rig.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), F = new Float64Array(1), U = new Uint32Array(F.buffer), res = {};
      const sum = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) { F[0] = a[i]; h = Math.imul(Math.imul(h ^ U[0], 16777619) ^ U[1], 16777619); } return a.length + '#' + (h >>> 0); };
      for (const ch of people) { const two = []; for (let n = 0; n < 2; n++) { const was = { ...limbStats }, t0 = performance.now(), av = RS.net.makeAvatar({ id: `lk-${ch}-${n}`, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 3000 && !(g.mesh && g.ready); i++) await wait(5); const ms = Math.round(performance.now() - t0); await wait(30);
          const geo = g.mesh.geometry, o = {}; for (const k in geo.attributes) if (geo.attributes[k].array.length) o[k] = sum(geo.attributes[k].array); two.push({ o, ms, made: limbStats.made - was.made, kept: limbStats.kept - was.kept, N: Object.keys(o).length }); av.dispose(); await wait(30); } res[ch] = two; }
      return res; }, who);
    let a = 0, z = 0; for (const [ch, [x, y]] of Object.entries(out)) { a += x.ms; z += y.ms; const off = Object.keys(x.o).filter(k => x.o[k] !== y.o[k]); C.ok(x.N >= 3 && y.N === x.N && !off.length, `${ch}: made a second time, ${off.join(', ') || 'something'} isn't the same (${x.N}, ${y.N})`); C.ok(y.kept >= 1 && !y.made, `${ch}: the second time wasn't from what was kept (${y.kept} kept, ${y.made} worked out again)`); }
    console.log(`  ${who.length} people: ${a} ms the first time, ${z} ms the second`); C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, String(e.stack || e).slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
