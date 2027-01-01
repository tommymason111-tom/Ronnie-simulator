// ONE COPY OF A BODY'S LISTS (js/handmesh.js bodyCopy): the finished shape is kept once for each model, and every body of it used to
// get a whole copy: ~20MB held twice at a Search & Destroy in the pub. Now its places, normals, picture places, bone weights, skin tone
// and triangles are all the kept one's, which is safe only while nobody writes in them or lets go of them. Upright phone:
//   1. every body in the match reads the kept lists, its bones' numbers are held as whole numbers, and it has a tag of its own (what Joe's emotes
//      work out for one body is noted by it: js/emotekit/joe.js bodyKey; two bodies of a model never the same one)
//   2. a body's belly swell is let go of once it's on the chip, and it's the same numbers again when it's asked for (js/letgo.js remade)
//   3. played on, the squad called in twice, another match (the old bodies let go of): the
//      kept lists are the very same numbers as at the start, and no body is left empty (the invisible squad of 2.31.419)
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('bodyshare'), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'snd' }); await sleep(1000);
    await p.evaluate(async () => { const url = (f) => performance.getEntriesByType('resource').map(e => e.name).find(n => n.split('?')[0].endsWith(f)), L = await import(url('/js/letgo.js')), Q = await import(url('/js/quality.js'));
      const hash = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let h = 2166136261; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0; return h; }, met = new Map();
      window.__swell = async () => { const l = [...Q.bodies()].map(r => r.mesh && r.mesh.geometry.morphAttributes.position && r.mesh.geometry.morphAttributes.position[0]).filter(m => m && m.held), h = l.map(m => hash(m.array)); await new Promise(r => setTimeout(r, 9500));
        const gone = l.filter(m => !m.held()).length; return { n: l.length, gone, wrong: l.filter((m, i) => hash(m.array) !== h[i]).length, flat: l.filter(m => !m.array.some(x => x)).length }; };
      window.__bodies = () => { const o = { n: 0, own: [], empty: 0, tags: new Set(), changed: [], lists: 0, saved: 0 }, seen = new Set();
        for (const r of Q.bodies()) { const g = r.qlod && r.qlod.base; if (!g || !g.attributes.skinIndex || !r.rigged) continue; o.n++; const P = g.attributes.position; if (!P.array.length || !g.index.array.length) { o.empty++; continue; } o.tags.add(g.tag); if (!(g.attributes.skinIndex.array instanceof Uint16Array)) o.own.push((r.modelKey || '') + ' bones as floats');
          for (const [k, a] of [...Object.entries(g.attributes), ['index', g.index]]) { if (!/^(position|normal|uv|skinIndex|skinWeight|color|aTone|index)$/.test(k)) continue; if (!L.isLent || !L.isLent(a.array)) { o.own.push((r.modelKey || '') + ' ' + k); continue; }
            o.saved += a.array.byteLength; if (!met.has(a.array)) met.set(a.array, [hash(a.array), k]); seen.add(a.array); } }
        for (const [a, [h, k]] of met) if (!a.length || hash(a) !== h) o.changed.push(k + (a.length ? ' written in' : ' let go of')); o.lists = met.size; o.tags.delete(undefined); o.tags = o.tags.size; return o; }; });
    await p.waitForFunction(() => __bodies().n >= 6, null, { timeout: 60000, polling: 500 }).catch(() => {});      // (the bots come in one by one)
    const a = await p.evaluate(() => __bodies()); console.log(`  bodyshare: ${a.n} bodies, ${(a.saved / 1e6).toFixed(1)}MB of their lists shared`);
    C.ok(a.n >= 5, `only ${a.n} bodies in the match`); C.ok(!a.own.length, `lists held twice: ${a.own.slice(0, 5).join(', ')} (${a.own.length})`); C.ok(a.tags === a.n - a.empty, `two bodies share a tag, or have none (${a.tags} of ${a.n})`); C.ok(!a.empty, `${a.empty} bodies empty`);
    const w = await p.evaluate(() => __swell()); console.log(`  bodyshare: ${w.gone} of ${w.n} belly swells let go of, made again the same`); C.ok(w.gone >= 1 && !w.wrong && !w.flat, `the belly swells: ${JSON.stringify(w)}`);
    const step = async (what, f) => { await p.evaluate(f); const r = await p.evaluate(() => __bodies()); console.log(`  bodyshare: ${what}: ${r.n} bodies, ${r.lists} lists`); C.ok(!r.changed.length, `${what}: the kept lists: ${r.changed.slice(0, 5).join(', ')}`); C.ok(r.n && !r.empty, `${what}: ${r.empty} of ${r.n} bodies empty`); };
    await step('played on', async () => { RS.renderer.setAnimationLoop(null); for (let i = 0; i < 240; i++) { RS.sim(1 / 30, 1 / 30); if (i % 8 === 0) await new Promise(r => setTimeout(r, 0)); } });
    const wait = `for (let i = 0; i < 90; i++) { RS.sim(1 / 30, 1 / 30); await new Promise(r => setTimeout(r, 15)); }`;
    for (const [m, what] of [['everyone', 'the squad called in'], ['everyone', 'the squad again'], ['snd', 'another match']]) await step(what, `(async () => { RS.newGame('${m}'); ${wait} })()`);
    C.ok(!p.errors.length, `page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`); await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
