// EACH BODY'S HANDS AND SKIN TONE, WORKED OUT BEFOREHAND (js/bodyprep.js, tools/hands/prep.mjs), 390x844 with touch:
//   - every squad model has a file, and what's in it is what the game works out itself, to the last bit
//   - a game uses them: nothing measured, nothing worked out, and nobody's hands or skin colour any different
//   - a file for another model (one number out) isn't used: worked out as before, and it says so
//   - nor is one that's missing, broken (a download cut short, rubbish) or in an older version's format: the same hands as ever, no error
//   - how each hand holds things comes with it (js/holdfits.js): the same hold as fitted here, for every food, prop and gun, and not used for
//     another shape or another hold
// PREP=tommy,ben (only those people)
import fs from 'fs'; import path from 'path';
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs'; import { holdList, fitHolds } from '../tools/hands/holdlist.mjs'; import { everyone } from '../tools/hands/people.mjs';

export default async function () {
  const C = checker(), b = await launch(), chars = process.env.PREP ? process.env.PREP.split(',') : everyone();
  // one after another, each person made as another player: what the game had for them, as one print, and how it came by it
  const some = chars.slice(0, 3);
  const run = async (how, who = chars) => {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), said = []; p.on('console', m => { if (/bodyprep:/.test(m.text())) said.push(m.text()); });
    await p.addInitScript((h) => { if (h === 'fresh') globalThis.__PREP_BUILD = {}; }, how);
    if (how === 'stale') await p.route(/_rig\.prep/, async (r) => { const z = await import('zlib'), B = z.gunzipSync(fs.readFileSync(path.join(ROOT, new URL(r.request().url()).pathname))), i = B.indexOf('"model":"') + 9; B[i] = B[i] === 48 ? 49 : 48; await r.fulfill({ body: z.gzipSync(B), contentType: 'application/octet-stream' }); });
    if (['gone', 'broken', 'old'].includes(how)) await p.route(/_rig\.prep/, async (r) => { if (how === 'gone') return r.fulfill({ status: 404, body: '' }); const z = await import('zlib'), Z = fs.readFileSync(path.join(ROOT, new URL(r.request().url()).pathname)); let body = Z.subarray(0, Z.length >> 1);
      if (how === 'old') { const B = z.gunzipSync(Z), i = B.indexOf('"fmt":') + 6; B[i]--; body = z.gzipSync(B); } else if (/tommy/.test(r.request().url())) body = Buffer.from('<html>not found</html>'); await r.fulfill({ body, contentType: 'application/octet-stream' }); });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const out = await p.evaluate(async ([chars, HL, FH]) => { const holdList = HL ? (0, eval)(HL) : null, fitHolds = (0, eval)(FH), H = await import('./js/holdfits.js'), G = await import('./js/grips.js'), holds = {};
      RS.renderer.setAnimationLoop(null); const P = await import('./js/bodyprep.js'), res = {}, A = await import('./js/anatomy.js');
      for (const ch of chars) { const pup = RS.net.makeAvatar({ id: 'bp_' + ch, name: '', char: ch }); pup.noTag = true;
        for (let i = 0; i < 1500 && !(pup.c.rag && pup.c.rag.mesh); i++) await new Promise(r => setTimeout(r, 20));
        const g = pup.c.rag, D = g.digits || {}, geo = g.mesh.geometry, at = geo.attributes, sum = (a) => (a ? P.bytesPrint(a.array.slice().buffer) : 'none');
        const plain = (k, v) => (v && v.isObject3D ? undefined : v && v.isMaterial ? undefined : ArrayBuffer.isView(v) ? P.bytesPrint(v.slice().buffer) : v instanceof Set ? [...v] : v instanceof Map ? [...v] : v), seen = new WeakSet();
        const hands = JSON.stringify(D, function (k, v) { v = plain(k, v); if (k === 'kept') return undefined; if (v && typeof v === 'object') { if (seen.has(v)) return 'again'; seen.add(v); } return v; }) || '';
        res[ch] = { url: g.modelUrl, digits: Object.keys(D).length, hands: P.bytesPrint(new TextEncoder().encode(hands).buffer), len: hands.length, skin: [sum(at.position), sum(at.skinIndex), sum(at.skinWeight), sum(geo.index)].join(), tone: sum(at.aTone), gain: JSON.stringify(A.skinTone(g)) };
        if (HL && D.lArmR && D.lArmR.kept) { const list = await holdList(g.height, !!D.lArmL.half, ch === chars[0] ? null : ['pint', 'burger', 'phone', 'bomb', 'plate#burger']), bad = [], q0 = H.holdStats.used; let far = 0, turn = 0;
          for (const e of await fitHolds(g, list)) { const K = H.keptHold(D[e.side], e.key, e.s, e.spec, () => e.parts); if (!K && /^(vocal)?mic$/.test(e.key)) continue; /* (the maker's name on Dylan's mic is as wide as this machine's own letters make it: another shape elsewhere, and its hold fitted there) */ if (!K) { bad.push(e.side + ' ' + e.key + ' not in the file'); continue; }
            const a = K.T.elements, z = e.b.T.elements, d = Math.hypot(a[12] - z[12], a[13] - z[13], a[14] - z[14]), t = Math.max(...e.b.q.map((x, i) => Math.abs(x - K.q[i]))); far = Math.max(far, d); turn = Math.max(turn, t); if (d > 5e-4 || t > 2e-3) bad.push(`${e.side} ${e.key}: ${(d * 1000).toFixed(2)} mm, ${t.toFixed(4)} out`); }
          const [side, key, type, s, obj] = list.find(x => x[1] === 'pint'), spec = G.gripOf(type), parts = G.partsOf(obj), moved = parts.map((q) => ({ ...q, M: q.M.clone().premultiply(new RS.THREE.Matrix4().makeTranslation(0.004, 0, 0)) }));
          if (H.keptHold(D[side], key, s, spec, () => moved)) bad.push('used for a thing of another shape'); if (H.keptHold(D[side], key, s, { ...spec, tilt: 9 }, () => parts)) bad.push('used for another hold');
          RS.scene.add(obj); const h = G.holdItem(g, side, obj, type), n = G.gripStats.bakes; if (!(h && h.bake && h.bake.file)) bad.push('a pint put in the hand had its hold fitted here'); obj.removeFromParent();
          holds[ch] = { n: list.length, used: H.holdStats.used - q0, bad, far, turn }; }
        try { pup.dispose(); } catch (e) {} }
      const F = {}; for (const url in globalThis.__PREP_BUILD || {}) { const e = __PREP_BUILD[url], f = await (async () => { const was = globalThis.__PREP_BUILD; globalThis.__PREP_BUILD = undefined; try { return await P.fetchPrep(url); } finally { globalThis.__PREP_BUILD = was; } })();
        F[url] = { file: !!f, hands: !!f && P.same(f.data.hands, e.hands), tone: !!f && !!e.tone === !!f.data.tone && (!e.tone || P.same(f.data.tone, e.tone)) }; }
      return { res, F, holds, stats: { ...P.prepStats } }; }, [who, how === 'file' ? '(' + holdList + ')' : '', '(' + fitHolds + ')']);
    out.said = said; out.errors = [...new Set(p.errors)]; await p.context().close(); return out; };
  try {
    const fresh = await run('fresh'), file = await run('file'), stale = await run('stale'), bad = {}; for (const how of ['gone', 'broken', 'old']) bad[how] = await run(how, some);
    // (another browser's sines differ in the last place: there it's only that the files are used, and nothing worked out. iPhones are what they're for)
    const exact = !process.env.BROWSER || process.env.BROWSER === 'chromium';
    if (exact) for (const [url, f] of Object.entries(fresh.F)) C.ok(f.file && f.hands && f.tone, `${url}: its file isn't what the game works out: ${JSON.stringify(f)} (node tools/hands/prep.mjs)`);
    C.ok(Object.keys(fresh.F).length >= chars.length, `only ${Object.keys(fresh.F).length} models measured`);
    if (exact) for (const [name, o] of [['from the files', file], ['a stale file', stale], ...Object.entries(bad)]) for (const ch of bad[name] ? some : chars) { const a = fresh.res[ch], c = o.res[ch];
      for (const k of ['digits', 'len', 'hands', 'skin', 'tone', 'gain']) C.ok(a[k] === c[k], `${ch}, ${name}: ${k} different (${String(a[k]).slice(0, 80)} / ${String(c[k]).slice(0, 80)})`); }
    C.ok(file.stats.made === 0 && file.stats.tonesMade === 0 && file.stats.used >= chars.length, `with the files, hands were still worked out here: ${JSON.stringify(file.stats)} ${file.said.slice(0, 2).join(' | ')}`);
    C.ok(stale.stats.used === 0 && stale.said.length >= chars.length, `a stale file was used, or nothing said: ${JSON.stringify(stale.stats)}, said ${stale.said.length}`);
    for (const [how, o] of Object.entries(bad)) C.ok(o.stats.used === 0 && o.stats.made >= some.length, `a file that's ${how} was used, or the hands never worked out: ${JSON.stringify(o.stats)}`);
    for (const ch of chars) { const h = file.holds[ch]; C.ok(h && h.used > 0 && !(exact ? h.bad : h.bad.filter(x => /not in|used for/.test(x))).length, `${ch}'s holds: ${h ? h.bad.length + ' of ' + h.n + ' wrong: ' + h.bad.slice(0, 4).join('; ') : 'none in the file'}`); }
    for (const o of [fresh, file, stale, ...Object.values(bad)]) C.ok(!o.errors.length, 'page errors: ' + o.errors.slice(0, 3).join(' | '));
    const S = (o) => `hands ${Math.round(o.stats.ms)} ms (${o.stats.used} read, ${o.stats.made} measured), tone ${Math.round(o.stats.toneMs)} ms (${o.stats.tones} read, ${o.stats.tonesMade} worked out)`;
    console.log('  worked out here:', S(fresh)); console.log('  from the files: ', S(file)); console.log('  holds:', Object.entries(file.holds).map(([k, h]) => `${k} ${h.used}/${h.n}`).join(', '), 'at most', Math.max(...Object.values(file.holds).map(h => h.far * 1000)).toFixed(3), 'mm off');
  } catch (e) { C.ok(false, e.message.slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
