// EACH PERSON'S HANDS AS MEASURED, FROM A FILE (js/bodyprep.js, tools/hands/prep.mjs), 390x844 with touch:
//   - all sixteen made from their files and made with the hands measured here (rs_prep = '0') are the same body: every number of the skin, the bones' weights, the
//     hands' joints and axes, the skin's tone
//   - a file for another skin, one that's missing, one cut short and one in an older format aren't used: the same body as ever, no error
//   - the Tommy every game makes for itself is from his file (asked for as the page opens: js/main.js)
// PEOPLE=tommy,ben (only those). QUICK=1 (no bad files). (Another browser's sines differ in the last place: there it's only that the files are used, for all sixteen, and no error)
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';

export default async function () {
  const C = checker('bodyprep'), b = await launch(), all = fs.readdirSync(path.join(ROOT, 'assets/squad')).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort(), who = process.env.PEOPLE ? process.env.PEOPLE.split(',') : all;
  // everybody made once each on a page of their own (a second one of them would have the first one's hands), and every number of them
  const run = async (how, people) => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), said = []; p.on('console', m => { if (/bodyprep:/.test(m.text())) said.push(m.text()); }); if (how === 'measured') await p.addInitScript(() => { sessionStorage.setItem('rs_prep', '0'); });
    const wrong = { stale: (B) => { const i = B.indexOf('"v":[') + 5; B[i] = B[i] === 57 ? 49 : 57; return zlib.gzipSync(B); }, old: (B) => { const i = B.indexOf('"fmt":') + 6; B[i]--; return zlib.gzipSync(B); }, short: (B, Z) => Z.subarray(0, Z.length >> 1), gone: null };
    if (how in wrong) await p.route(/_rig\.prep/, async (r) => { if (how === 'gone') return r.fulfill({ status: 404, body: '' }); const Z = fs.readFileSync(path.join(ROOT, new URL(r.request().url()).pathname)); await r.fulfill({ body: wrong[how](zlib.gunzipSync(Z), Z), contentType: 'application/octet-stream' }); });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const out = await p.evaluate(async (people) => { RS.renderer.setAnimationLoop(null); const P = await import('./js/bodyprep.js'), R = await import('./js/rig.js'), { SQUAD } = await import('./js/squad.js'), { TOMMY_DEF } = await import('./js/tommy.js'), { fetchModel } = await import('./js/ragdoll.js'), res = {}, wait = (ms) => new Promise(r => setTimeout(r, ms)), F = new Float64Array(1), U = new Uint32Array(F.buffer);
      const mix = (h, x) => Math.imul(h ^ x, 16777619), num = (h, x) => { F[0] = x; return mix(mix(h, U[0]), U[1]); }, sum = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) h = num(h, a[i]); return a.length + '#' + (h >>> 0); };
      const say = (x, seen) => { if (x === null || typeof x !== 'object') return typeof x === 'function' ? '' : Object.is(x, -0) ? '-0' : String(x); if (seen.has(x)) return 'again'; seen.add(x); if (ArrayBuffer.isView(x)) return sum(x); if (x instanceof Set || x instanceof Map) return say([...x], seen);
        return Object.keys(x).filter(k => !/^(uuid|parent|children|face|breath0|t|simN|dq|dm|local|sp|jang|dirty|kept|matrix.*)$/.test(k)).map(k => k + ':' + say(x[k], seen)).join(); };
      const print = (x) => { const s = say(x, new Set()); let h = 2166136261; for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); return s.length + '#' + (h >>> 0); };
      // (your own body and whoever's standing about here had theirs measured as the place loaded, and once those are all in, everybody's are found again from the start)
      for (let i = 0, n = -1, k = 0; i < 100 && k < 10; i++) { k = P.prepStats.made === n && P.prepStats.known.has(RS.net.char || 'ronnie') ? k + 1 : 0; n = P.prepStats.made; await wait(200); }
      const urls = people.map(c => R.modelFor(c === 'tommy' ? TOMMY_DEF : SQUAD[c]).url); for (const u of urls) (await fetchModel(u)).scene.traverse(o => { if (o.userData && o.userData.rig) o.userData.rig = { ...o.userData.rig }; }); const first = { used: P.prepStats.used, tommy: P.prepStats.known.has('tommy') }; P.prepStats.known.clear(); P.prepStats.used = P.prepStats.made = P.prepStats.ms = 0; await P.prepAhead(urls);
      for (const ch of people) { const av = RS.net.makeAvatar({ id: 'bp-' + ch, name: '', char: ch }), g = av.c.rag; for (let i = 0; i < 1500 && !g.mesh; i++) await wait(20); await wait(50); const geo = g.mesh.geometry, o = {};
        for (const k in geo.attributes) o['skin ' + k] = sum(geo.attributes[k].array); o.triangles = sum(geo.index.array); o.hands = print(g.digits); o.fingers = Object.keys(g.digits || {}).length; o.axes = print(g.handAxes); o.feet = print(g.footAxes); o.bones = print(g.mesh.skeleton.bones.map(n => [n.name, ...n.matrix.elements])); o.tone = print([g.paint.uToneGain.value, g.paint.uToneGainL.value, g.paint.uToneGainP.value]); res[ch] = o; av.dispose(); }
      return { res, first, stats: { ...P.prepStats, known: 0 }, not: people.filter(c => !P.prepStats.known.has(c)) }; }, people);
    out.said = said; out.errors = [...new Set(p.errors)]; await p.context().close(); return out; };
  try {
    const here = await run('measured', who), file = await run('file', who), some = who.slice(0, 2), n = who.length; C.ok(process.env.PEOPLE || n === 16, `only ${n} people`);
    const exact = !process.env.BROWSER || process.env.BROWSER === 'chromium', same = (name, o, people) => { let bad = 0; if (!exact) return -1; for (const ch of people) { const x = here.res[ch], y = o.res[ch] || {}, d = Object.keys(x).filter(k => x[k] !== y[k]); if (d.length || !x.fingers) bad++; C.ok(!d.length && x.fingers, `${ch}, ${name}: not the body made with the hands measured here: ${d.map(k => `${k} ${x[k]} / ${y[k]}`).join('; ').slice(0, 300)}`); } return bad; };
    const bad = same('from the file', file, who); console.log(`  bodyprep: ${n} people from their files and measured here, ${bad} different. Hands ${Math.round(here.stats.ms)} ms measured, ${Math.round(file.stats.ms)} ms from the files`);
    C.ok(file.first.tommy && file.first.used > 0 && here.first.used === 0, `the page's own Tommy wasn't from his file: ${JSON.stringify([file.first, here.first])}`); C.ok(here.stats.used === 0 && here.stats.made === n, `measured: ${JSON.stringify(here.stats)}, not ${here.not}`); C.ok(file.stats.used === n, `the files weren't all used: ${JSON.stringify(file.stats)}, not ${file.not} ${file.said.slice(0, 2).join(' | ')}`); C.ok(!here.errors.length && !file.errors.length, 'page errors: ' + [...here.errors, ...file.errors].slice(0, 3).join(' | '));
    if (!process.env.QUICK) for (const how of ['stale', 'gone', 'short', 'old']) { const o = await run(how, some); same(`a file that's ${how}`, o, some); C.ok(o.stats.used === 0 && o.stats.made === some.length && !o.errors.length, `a file that's ${how}: ${JSON.stringify(o.stats)} ${o.errors.slice(0, 2)}`); if (how === 'stale') C.ok(o.said.length >= some.length, 'a stale file, and nothing said'); }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
