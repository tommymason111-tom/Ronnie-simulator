// HOW EVERYBODY HOLDS S&D'S BOMB, FROM A FILE (js/grips.js holdsAhead, tools/hands/holds.mjs), 390x844 with touch:
//   - all sixteen, carrying it and planting it: the hold from the file is the one fitted here (rs_holdfile = '0'), every number of it
//   - in a real match, the bomb put in a bot's hand comes from the file: nothing fitted, no freeze
//   - a file for another hand, one that's missing and one cut short aren't used: the same hold as ever, no error
// QUICK=1 (no bad files). (Another browser's sines differ in the last place: there it's only that the file's used, for all sixteen, within a hundredth of a millimetre, and no error)
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

export default async function () {
  const C = checker('bombhold'), b = await launch(), all = fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort();
  const page = async (how) => { const p = await newPage(b, { width: 390, height: 844, mobile: true }); p.said = []; p.on('console', m => { if (/grips:/.test(m.text())) p.said.push(m.text()); }); if (how === 'fitted') await p.addInitScript(() => { sessionStorage.setItem('rs_holdfile', '0'); });
    const wrong = { stale: (B) => { let i = B.indexOf('"hand":[', B.indexOf('|lArmL')) + 8; for (; i > 7; i = B.indexOf('"hand":[', i) + 8) B[i] = B[i] === 57 ? 49 : 57; return zlib.gzipSync(B); }, short: (B, Z) => Z.subarray(0, Z.length >> 1), gone: null };
    if (how in wrong) await p.route(/_holds\.prep/, async (r) => { if (how === 'gone') return r.fulfill({ status: 404, body: '' }); const Z = fs.readFileSync(path.join(ROOT, new URL(r.request().url()).pathname)); await r.fulfill({ body: wrong[how](zlib.gunzipSync(Z), Z), contentType: 'application/octet-stream' }); }); return p; };
  // everybody's hold of it, both sizes, and what it took
  const run = async (how, people) => { const p = await page(how); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const out = await p.evaluate(async (people) => { RS.renderer.setAnimationLoop(null); const G = await import('./js/grips.js'), { bombModel, BOMB_HELD } = await import('./js/snd.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), m = bombModel().mesh, res = {}, side = 'lArmL'; RS.scene.add(m); await G.holdsAhead('bomb', m); let ms = 0; const stats = { bakes: 0, ready: 0 }, S = G.gripStats;      // (the bomb's own: whoever's about in the place has a drink to hold)
      for (const ch of people) { const av = RS.net.makeAvatar({ id: 'bh-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !g.mesh; i++) await wait(20);
        for (const s of BOMB_HELD) { m.scale.setScalar(s); const t0 = performance.now(), n0 = S.bakes, r0 = S.ready, h = G.holdItem(g, side, m, 'bomb'); ms += performance.now() - t0; stats.bakes += S.bakes - n0; stats.ready += S.ready - r0; const k = h && h.bake; res[ch + ' ' + s] = k && k.q ? { q: [...k.q], T: [...k.T.elements], pen: k.pen, out: k.out, frame: k.frame, on: JSON.stringify([k.contact, k.tuck]) } : null; } av.dispose(); }
      // (the bomb's shape as it's kept to measure against: flat lists of numbers, no little list for each cell; every point in it once, in one cell)
      const Q = G.surfaceOf('bomb', m), kept = { lists: 0, mb: 0, maps: 0 }, seen = new Set(), walk = (x) => { if (!x || typeof x !== 'object' || seen.has(x)) return; seen.add(x); if (ArrayBuffer.isView(x)) { kept.lists++; kept.mb += x.byteLength / 1048576; } else if (x instanceof Map) kept.maps++; else for (const k in x) walk(x[k]); }; walk(Q);
      kept.once = Q.hash.list.length === Q.n && [...Q.hash.list].sort((a, b) => a - b).every((v, i) => v === i); let n = 0; for (let h = 0; h <= Q.hash.mask; h++) if (Q.hash.key[h] !== -1) n += Q.hash.to[h] - Q.hash.at[h]; kept.all = n === Q.n;
      return { res, ms, stats, kept }; }, people); out.said = p.said; out.errors = [...new Set(p.errors)]; await p.context().close(); return out; };
  try {
    const exact = !process.env.BROWSER || process.env.BROWSER === 'chromium', off = exact ? 0 : 1e-5, n = all.length * 2; C.ok(all.length === 16, `only ${all.length} people`);
    const same = (name, x, y) => { let bad = 0; for (const k of Object.keys(y)) { const a = x[k], o = y[k]; let d = a && o ? 0 : Infinity; if (a && o) for (const w of ['q', 'T']) a[w].forEach((v, i) => { d = Math.max(d, Math.abs(v - o[w][i])); }); if (a && o && exact && (a.pen !== o.pen || a.out !== o.out || a.frame !== o.frame || a.on !== o.on)) d = Infinity; if (!(d <= off)) bad++; C.ok(d <= off, `${name}: ${k} is held differently (${d})`); } return bad; };
    const here = await run('fitted', all), file = await run('file', all), bad = same('from the file', here.res, file.res);
    console.log(`  bombhold: ${all.length} people, carrying it and planting it, from the file and fitted here: ${bad} of ${n} different. ${Math.round(here.ms)} ms fitted, ${Math.round(file.ms)} ms from the file`);
    C.ok(here.stats.ready === 0 && here.stats.bakes === n, `fitted: ${JSON.stringify(here.stats)}`); C.ok(file.stats.ready === n && file.stats.bakes === 0, `the file wasn't used for everybody: ${JSON.stringify(file.stats)} ${file.said[0] || ''}`); C.ok(!here.errors.length && !file.errors.length, 'page errors: ' + [...here.errors, ...file.errors].slice(0, 3));
    C.ok(here.kept.maps === 0 && here.kept.lists < 25 && here.kept.mb < 5 && here.kept.once && here.kept.all, `the bomb's shape isn't kept flat: ${JSON.stringify(here.kept)}`);
    // a real match: the bomb put in a bot's hand
    for (const how of ['fitted', 'file']) { const p = await page(how); await startGame(p, { place: 'pub', mode: 'snd', dev: true });
      const r = await p.waitForFunction(() => { const s = RS.director.snd; return s && s.phase === 'buy' && [...s.puppets.values()].some(x => x.c && x.c.rag && x.c.rag.mesh && x.c.rag.digits); }, null, { timeout: 60000, polling: 50 }).then(() => p.evaluate(async () => { const G = await import('./js/grips.js'), s = RS.director.snd, id = [...s.puppets.keys()].find(k => { const g = s.puppets.get(k).c.rag; return g.mesh && g.digits; });
        RS.renderer.setAnimationLoop(null); const was = { ...G.gripStats }, t0 = performance.now(); s.bomb = { st: 'carried', id }; for (let i = 0; i < 3; i++) s.bombTick(1 / 30); return { ms: performance.now() - t0, held: s.bombRag === s.puppets.get(id).c.rag, bakes: G.gripStats.bakes - was.bakes, ready: G.gripStats.ready - was.ready, used: G.gripStats.ready }; }), (e) => ({ err: String(e).slice(0, 200) }));
      console.log(`  bombhold: in a match, the bomb into a bot's hand, ${how}: ${Math.round(r.ms)} ms (${r.bakes} fitted, ${r.ready} from the file)`); C.ok(r.held, `${how}: the bot isn't holding it: ${JSON.stringify(r)}`); if (how === 'file') C.ok(r.bakes === 0 && r.used > 0, `in a match the file wasn't used: ${JSON.stringify(r)} ${p.said[0] || ''}`); C.ok(!p.errors.length, `${how}: page errors in the match: ${p.errors.slice(0, 2)}`); await p.context().close(); }
    if (!process.env.QUICK) for (const how of ['stale', 'gone', 'short']) { const some = all.slice(0, 2), o = await run(how, some); same(`a file that's ${how}`, here.res, o.res); C.ok(o.stats.ready === 0 && o.stats.bakes === some.length * 2 && !o.errors.length, `a file that's ${how}: ${JSON.stringify(o.stats)} ${o.errors.slice(0, 2)}`); }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
