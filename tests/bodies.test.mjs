// PEOPLE'S BODIES, MADE BEHIND THE LOADING SCREEN (js/bodies.js), 390x844 with touch:
//   - as PLAY is tapped everyone the game starts with has their body already: nobody's model put on a ragdoll as the game starts, nobody missing or
//     without a body in the first frame
//   - a body made ahead is the same as one made on the spot: its skin, its hands, its bones, its height
//   - they're not all kept: nothing's left waiting once the game's over
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CASES = [['pub', 'roam', 8], ['pub', 'snd', 0], ['restaurant', 'date', 8]];
export default async function () {
  const C = checker('bodies'), b = await launch();
  const look = (p) => p.evaluate(async () => { const P = await import('./js/bodyprep.js'), out = {}, sum = (a) => (a ? P.bytesPrint(a.array.slice().buffer) : 'none');
    for (const c of RS.director.cast) { const r = c.rag; if (!r || !r.mesh) continue; const at = (r.qlod ? r.qlod.base : r.mesh.geometry).attributes; out[c.id || 'tommy'] = [sum(at.position), sum(at.skinIndex), sum(at.skinWeight), sum(at.normal), Object.keys(r.digits || {}).join(), r.height.toFixed(5), r.bones.length, r.bodies ? r.bodies.length : 0].join('|'); } return out; });
  try {
    let seen = {};
    for (const [place, mode, least] of CASES) { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place, mode, dev: true, play: false });
      const r = await p.evaluate(async () => { const B = await import('./js/bodies.js'); RS.renderer.setAnimationLoop(null); const s0 = { ...B.bodyStats }, seen = [];
        const { Ragdoll } = await import('./js/ragdoll.js'), was = Ragdoll.prototype.loadModel; Ragdoll.prototype.loadModel = function (u) { if (!this.fp) seen.push(String(u).split('/').pop().split('?')[0]); return was.apply(this, arguments); };
        document.getElementById('play-flat').click(); const at = RS.director.cast.filter(c => c.id !== 'tommy' || c.active).map(c => [c.id || 'tommy', !!(c.rag && c.rag.mesh)]);
        for (let i = 0; i < 40; i++) RS.sim(1 / 30);      // (S&D's teams go up one bot a frame)
        const S = RS.director.snd, pu = S ? [...S.puppets.values()].map(q => [q.c && q.c.id || '?', !!(q.c && q.c.rag && q.c.rag.mesh)]) : [];
        Ragdoll.prototype.loadModel = was; return { s0, s1: { ...B.bodyStats }, at, pu, seen }; });
      C.ok(r.s0.made > 0, `${place} ${mode}: no bodies made behind the loading screen`);
      C.ok(!r.seen.length, `${place} ${mode}: ${r.seen.length} models put on a body as the game started (${r.seen.slice(0, 5).join(', ')})`);
      C.ok(r.at.every(x => x[1]) && r.pu.every(x => x[1]) && r.at.length >= least, `${place} ${mode}: someone without a body in the first frames: ${JSON.stringify([...r.at, ...r.pu].filter(x => !x[1]))}, ${r.at.length} there`);
      if (mode === 'snd') C.ok(r.pu.length >= 5, `S&D: ${r.pu.length} bots drawn in the first frames`);
      if (mode === 'roam') seen = await look(p);
      console.log(`  ${place} ${mode}: ${r.s0.made} made ahead (${Math.round(r.s0.ms)} ms), ${r.s1.taken} taken as it started`);
  const hs = await p.evaluate(async () => { const H = await import('./js/holdfits.js'); return H.holdStats; }); console.log(`    holds from the files: ${hs.used}, not: ${hs.other} ${JSON.stringify((hs.not || []).slice(0, 12))}`);
      const left = await p.evaluate(async () => { const B = await import('./js/bodies.js'); B.none(); return { kept: B.waiting() }; }); C.ok(left.kept === 0, `${left.kept} bodies still kept`);
      C.ok(!p.errors.length, `${place} ${mode}: page errors ${p.errors.slice(0, 2).join(' | ')}`); await p.context().close(); }
    { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(() => { try { sessionStorage.setItem('rs_bodies', '0'); } catch (e) {} });
      await startGame(p, { place: 'pub', mode: 'roam', dev: true }); for (let i = 0; i < 60 && !(await p.evaluate(() => RS.director.cast.every(c => c.rag && c.rag.mesh))); i++) await sleep(500);
      const now = await look(p); let n = 0; for (const id in seen) if (now[id]) { n++; C.ok(now[id] === seen[id], `${id}'s body made ahead isn't the one made on the spot: ${seen[id]} / ${now[id]}`); } C.ok(n >= 6, `only ${n} people compared`); await p.context().close(); }
  } catch (e) { C.ok(false, e.message.slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
