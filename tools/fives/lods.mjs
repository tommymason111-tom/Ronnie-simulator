// KICK ABOUT: each person's body for across the pitch (js/fives/kit.js reads them). Their own skinned model as the game makes it, with fewer
// triangles over the SAME points: only lists of points are kept, so a body switching to one makes nothing, holds nothing twice and needs no new
// shader. Two lists a person: across the pitch (~23k; the part round their trunk comes first: that's the bib) and the crowd at the fence (~7k).
//   assets/fives/<id>.lod     header (js/fives/kit.js readLod), then the lists, meshopt-packed: ~85 KB a person
// Again after anybody's model or hands change (tests/fivesview.test.mjs says when they no longer fit; the game then draws the full body, nothing breaks):
//   cd tools && npm install && cd .. && node tools/fives/lods.mjs [ids]      (tests/ needs its own npm ci: it opens the game)
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { launch, newPage, startGame } from '../../tests/lib/game.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), at = process.env.MESHOPT || path.join(ROOT, 'tools/node_modules/meshoptimizer');
const { MeshoptSimplifier: SIM0, MeshoptEncoder: ENC } = await import(pathToFileURL(path.join(at, 'index.module.js')).href); const SIM = process.env.SEAMS ? (await import(pathToFileURL(path.join(process.env.SEAMS, 'meshopt_simplifier.js')).href)).MeshoptSimplifier : SIM0;      // (SEAMS: the folder of meshoptimizer 1.0, whose thinner can cross a picture's seams. Only its thinner: the game can't open what its packer makes)
await SIM.ready; await ENC.ready; SIM.useExperimentalFeatures = true;
const ALL = ['ronnie', 'tommy', 'chloe', 'lewis', 'harry', 'aidan', 'noah', 'oliver', 'dylan', 'connor', 'ethan', 'ian', 'alfie', 'aidanw', 'ben', 'joe'], ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const NB = (id) => id + (/rs_newbody=1/.test(process.env.RS_SS || '') ? '_body' : ''), T1 = +process.env.T1 || 23000, T2 = +process.env.T2 || 7000;
const b = await launch();
try {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  await p.evaluate(() => { RS.renderer.setAnimationLoop(null); window.b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }; });
  for (const id of ids) {
    const r = await p.evaluate(async (id) => {
      const a = RS.net.makeAvatar({ id: 'lod_' + id, name: id, char: id }), r = a.c.rag; for (let i = 0; i < 600 && !(r.modelLoaded && r.mesh); i++) await new Promise(f => setTimeout(f, 50));
      const kit = await import('./js/fives/kit.js'), g = r.qlod ? r.qlod.base : r.mesh.geometry, A = g.attributes, n = A.position.count, f = (at, k) => { const o = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) o[i * k + c] = at.getComponent(i, c); return o; };
      // (how much of each point goes with each part: a list never joins an arm to the trunk it hangs by)
      const co = r.rig && r.rig.coarse, nb = co ? Math.max(...co) + 1 : r.bones.length, share = new Float32Array(n * nb); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const b = A.skinIndex.getComponent(i, j); share[i * nb + (co ? co[b] : b)] += A.skinWeight.getComponent(i, j); }
      const out = { sig: kit.signOf(g), n, nb, names: r.rig ? r.rig.names.slice(0, nb) : r.list.map(p => p.name), pos: b64(f(A.position, 3)), nor: b64(f(A.normal, 3)), uv: b64(f(A.uv, 2)), share: b64(share), idx: b64(new Uint32Array(g.index.array)), bib: kit.bibShape(r) };
      a.c.rag.group.visible = false; return out; }, id);
    const F = (s) => { const q = Buffer.from(s, 'base64'); return new Float32Array(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength)); }, q0 = Buffer.from(r.idx, 'base64'), idx = new Uint32Array(q0.buffer.slice(q0.byteOffset, q0.byteOffset + q0.byteLength)), pos = F(r.pos), nor = F(r.nor), uv = F(r.uv), share = F(r.share), n = r.n;
    const G = (nm) => { const s = /l$/i.test(nm) ? 0 : 1; return /arm|hand|finger|middle/i.test(nm) ? s : /thigh|shin|leg|foot|toe/i.test(nm) ? 2 + s : /^head|jaw/i.test(nm) ? 4 : 5; }, group = r.names.map(G), K = 11, att = new Float32Array(n * K);
    const limb = new Float32Array(n * 6); for (let i = 0; i < n; i++) { for (let j = 0; j < r.nb; j++) limb[i * 6 + group[j]] += share[i * r.nb + j]; att.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * K); for (let j = 0; j < 6; j++) att[i * K + 5 + j] = limb[i * 6 + j]; }
    const W = [0.35, 0.35, 0.35, 1.2, 1.2, 0.25, 0.25, 0.25, 0.25, 0.4, 0.2], less = (src, tris, err) => SIM.simplifyWithAttributes(src, pos, 3, att, K, W, null, tris * 3, err, []);
    const flat = (a, b, c) => Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[c * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1])) < 1e-9;
    const src = process.env.SEAMS ? idx.filter((_, i) => { const k = i - i % 3; return !(limb[idx[k] * 6 + 4] > 0.5 && flat(idx[k], idx[k + 1], idx[k + 2])); }) : idx, [l1, e1] = less(src, T1, 0.05), s2 = less(l1, T2, 0.05); let [l2, e2] = s2;
    // (a body in layers, all seams, stops short: from its points alone, as roughly as it takes: it's only ever seen across the fence)
    if (l2.length > T2 * 3.6) {
      if (process.env.SEAMS) {      // (SEAMS, above: Tommy's head is 1,345 pieces, and the line above left him without one. His head on its own, never across a seam, without the slivers that fill its cracks (one colour each: thinned, they grew into dark marks on his face); the rest across them)
        const hd = [], bd = []; for (let i = 0; i < l1.length; i += 3) (limb[l1[i] * 6 + 4] > 0.5 ? hd : bd).push(l1[i], l1[i + 1], l1[i + 2]); const a2 = att.slice(); for (let i = 0; i < n; i++) { a2[i * K + 3] *= 4; a2[i * K + 4] *= 4; }
        const H = SIM.simplifyWithAttributes(new Uint32Array(hd), pos, 3, att, K, W, null, 4500, 0.3, []), D = SIM.simplifyWithAttributes(new Uint32Array(bd), pos, 3, a2, K, W, null, Math.max(7500, T2 * 3 - H[0].length), 0.3, ['Permissive']); l2 = new Uint32Array([...H[0], ...D[0]]); e2 = Math.max(H[1], D[1]); console.log('head', hd.length / 3, H[0].length / 3, 'rest', bd.length / 3, D[0].length / 3);
      }
      else {      // (the head by itself: it's small and in pieces of its own, and 'Prune' threw the whole of it away)
        const hd = [], tr = []; for (let i = 0; i < l1.length; i += 3) (limb[l1[i] * 6 + 4] > 0.5 ? hd : tr).push(l1[i], l1[i + 1], l1[i + 2]); const q = (a, n, f) => SIM.simplify(new Uint32Array(a), pos, 3, n * 3, 0.1, f), h = q(hd, Math.round(T2 * 0.22), []), t = q(tr, Math.round(T2 * 0.78), ['Prune']); if (h[0].length + t[0].length < l2.length) { l2 = new Uint32Array([...h[0], ...t[0]]); e2 = Math.max(h[1], t[1]); } console.log('  in two:', hd.length / 3, '->', h[0].length / 3, 'head,', tr.length / 3, '->', t[0].length / 3, 'the rest'); } }
    // the bib: every triangle of the first round the trunk, inside its outline (and a little over: the shader cuts it clean)
    const B = r.bib, bib = [], rest = []; for (let i = 0; i < l1.length; i += 3) { let ok = true, some = false; for (let k = 0; k < 3; k++) { const v = l1[i + k], arm = limb[v * 6] + limb[v * 6 + 1], y = pos[v * 3 + 1]; if (limb[v * 6 + 4] > 0.55 || arm > 0.93 || y < B.hem - 0.06 * B.k || y > B.neck + 0.07 * B.k) ok = false; else some = true; } (ok && some ? bib : rest).push(l1[i], l1[i + 1], l1[i + 2]); }
    // (the triangles in the order a chip likes them, and the packer: neighbours together. The points stay where they are)
    const order = (a) => { const c = new Uint32Array(a), [map] = ENC.reorderMesh(c, true, true), back = new Uint32Array(n); for (let i = 0; i < map.length; i++) if (map[i] !== 0xffffffff) back[map[i]] = i; return c.map(v => back[v]); };
    const lists = [new Uint32Array([...order(bib), ...order(rest)]), order(l2)], packed = lists.map(a => ENC.encodeIndexBuffer(new Uint8Array(new Uint32Array(a).buffer), a.length, 4)), head = new Uint32Array([0x444c5635, 2, r.sig >>> 0, r.n, idx.length, bib.length, ...lists.flatMap((a, i) => [a.length, packed[i].length])]);
    const file = Buffer.concat([Buffer.from(head.buffer), ...packed.map(a => Buffer.from(a))]); fs.writeFileSync(path.join(ROOT, 'assets/fives', NB(id) + '.lod'), file);
    console.log(id, r.n, 'points', idx.length / 3, '->', l1.length / 3, l2.length / 3, 'bib', bib.length / 3, 'err', e1.toFixed(4), e2.toFixed(4), (file.length / 1024).toFixed(0) + 'KB');
  }
  if (p.errors.length) console.log('errors', p.errors.slice(0, 3));
} finally { await b.close(); }
