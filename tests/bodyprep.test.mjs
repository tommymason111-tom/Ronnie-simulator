// EACH BODY'S HANDS AND SKIN TONE, WORKED OUT BEFOREHAND (js/bodyprep.js, tools/hands/prep.mjs), 390x844 with touch:
//   - every squad model has a file, and what's in it is what the game works out itself, to the last bit
//   - a game uses them: nothing measured, nothing worked out, and nobody's hands or skin colour any different
//   - a file for another model (one number out) isn't used: worked out as before, and it says so
// PREP=tommy,ben (only those people)
import fs from 'fs'; import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
const ALL = 'tommy,ronnie,ethan,ben,lewis,chloe,aidanw,aidan,dylan,ian,oliver,noah,harry,alfie,connor';

export default async function () {
  const C = checker(), b = await launch(), chars = (process.env.PREP || ALL).split(',');
  // one after another, each person made as another player: what the game had for them, as one print, and how it came by it
  const run = async (how) => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), said = []; p.on('console', m => { if (/bodyprep:/.test(m.text())) said.push(m.text()); });
    await p.addInitScript((h) => { if (h === 'fresh') globalThis.__PREP_BUILD = {}; }, how);
    if (how === 'stale') await p.route(/_rig\.prep/, async (r) => { const z = await import('zlib'), B = z.gunzipSync(fs.readFileSync(path.join(ROOT, new URL(r.request().url()).pathname))), i = B.indexOf('"model":"') + 9; B[i] = B[i] === 48 ? 49 : 48; await r.fulfill({ body: z.gzipSync(B), contentType: 'application/octet-stream' }); });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const out = await p.evaluate(async (chars) => {
      RS.renderer.setAnimationLoop(null); const P = await import('./js/bodyprep.js'), res = {}, A = await import('./js/anatomy.js');
      for (const ch of chars) { const pup = RS.net.makeAvatar({ id: 'bp_' + ch, name: '', char: ch }); pup.noTag = true;
        for (let i = 0; i < 1500 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 20));
        const g = pup.c.rag, D = g.digits || {}, geo = g.mesh.geometry, at = geo.attributes, sum = (a) => (a ? P.bytesPrint(a.array.slice().buffer) : 'none');
        const plain = (k, v) => (v && v.isObject3D ? undefined : v && v.isMaterial ? undefined : ArrayBuffer.isView(v) ? P.bytesPrint(v.slice().buffer) : v instanceof Set ? [...v] : v instanceof Map ? [...v] : v), seen = new WeakSet();
        const hands = JSON.stringify(D, function (k, v) { v = plain(k, v); if (v && typeof v === 'object') { if (seen.has(v)) return 'again'; seen.add(v); } return v; }) || '';
        res[ch] = { url: g.modelUrl, digits: Object.keys(D).length, hands: P.bytesPrint(new TextEncoder().encode(hands).buffer), len: hands.length, skin: [sum(at.position), sum(at.skinIndex), sum(at.skinWeight), sum(geo.index)].join(), tone: sum(at.aTone), gain: JSON.stringify(A.skinTone(g)) };
        try { pup.dispose(); } catch (e) {} }
      const F = {}; for (const url in globalThis.__PREP_BUILD || {}) { const e = __PREP_BUILD[url], f = await (async () => { const was = globalThis.__PREP_BUILD; globalThis.__PREP_BUILD = undefined; try { return await P.fetchPrep(url); } finally { globalThis.__PREP_BUILD = was; } })();
        F[url] = { file: !!f, hands: !!f && P.same(f.data.hands, e.hands), tone: !!f && !!e.tone === !!f.data.tone && (!e.tone || P.same(f.data.tone, e.tone)) }; }
      return { res, F, stats: { ...P.prepStats } }; }, chars);
    out.said = said; out.errors = [...new Set(p.errors)]; await p.context().close(); return out; };
  try {
    const fresh = await run('fresh'), file = await run('file'), stale = await run('stale');
    // (another browser's sines differ in the last place: there it's only that the files are used, and nothing worked out. iPhones are what they're for)
    const exact = !process.env.BROWSER || process.env.BROWSER === 'chromium';
    if (exact) for (const [url, f] of Object.entries(fresh.F)) C.ok(f.file && f.hands && f.tone, `${url}: its file isn't what the game works out: ${JSON.stringify(f)} (node tools/hands/prep.mjs)`);
    C.ok(Object.keys(fresh.F).length >= chars.length, `only ${Object.keys(fresh.F).length} models measured`);
    if (exact) for (const [name, o] of [['from the files', file], ['a stale file', stale]]) for (const ch of chars) { const a = fresh.res[ch], c = o.res[ch];
      for (const k of ['digits', 'len', 'hands', 'skin', 'tone', 'gain']) C.ok(a[k] === c[k], `${ch}, ${name}: ${k} different (${String(a[k]).slice(0, 80)} / ${String(c[k]).slice(0, 80)})`); }
    C.ok(file.stats.made === 0 && file.stats.tonesMade === 0 && file.stats.used >= chars.length, `with the files, hands were still worked out here: ${JSON.stringify(file.stats)} ${file.said.slice(0, 2).join(' | ')}`);
    C.ok(stale.stats.used === 0 && stale.said.length >= chars.length, `a stale file was used, or nothing said: ${JSON.stringify(stale.stats)}, said ${stale.said.length}`);
    for (const o of [fresh, file, stale]) C.ok(!o.errors.length, 'page errors: ' + o.errors.slice(0, 3).join(' | '));
    const S = (o) => `hands ${Math.round(o.stats.ms)} ms (${o.stats.used} read, ${o.stats.made} measured), tone ${Math.round(o.stats.toneMs)} ms (${o.stats.tones} read, ${o.stats.tonesMade} worked out)`;
    console.log('  worked out here:', S(fresh)); console.log('  from the files: ', S(file));
  } catch (e) { C.ok(false, e.message.slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
