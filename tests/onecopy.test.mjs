// ONE COPY, NOT TWO (an iPhone closed the page in the middle of a match, 2026-12-23). A person's finished shape is kept once it's made and
// every body of theirs is a copy of it, so the hands file it was made from (js/handdata.js, ~2MB a person) is let go of. Upright phone, all
// sixteen: after somebody's first body their file's lists have gone; their next body is the same as the last to the number; and with
// the kept shape lost as well, the file's fetched again and the body's still the same, never hands made another way. OC= picks: hands
import { launch, newPage, startGame, checker } from './lib/game.mjs';
const WHO = 'tommy,ronnie,lewis,noah,chloe,harry,oliver,dylan,connor,ethan,ian,alfie,ben,joe,aidan,aidanw'.split(',');
const DO = {
  async hands(C, b) {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), said = []; p.on('console', m => { if (/hands|handmesh/i.test(m.text())) said.push(m.text().slice(0, 120)); }); await startGame(p, { place: 'garden', mode: 'roam' });
    const R = await p.evaluate(async (WHO) => { RS.renderer.setAnimationLoop(null); const { fetchModel } = await import('./js/ragdoll.js'), { modelFor } = await import('./js/rig.js'), { SQUAD } = await import('./js/squad.js'), { TOMMY_DEF } = await import('./js/tommy.js'), wait = (ms) => new Promise(f => setTimeout(f, ms)), out = [];
      const sum = (g) => { let h = 2166136261, n = 0; for (const k of [...Object.keys(g.attributes).sort(), 'index']) { const a = (k === 'index' ? g.index : g.attributes[k]).array, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); n += u.length; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); } return (h >>> 0) + ' of ' + n; };
      const body = async (c) => { const av = RS.net.makeAvatar({ id: 'oc-' + c + Math.random(), name: c, char: c }), g = av.c.rag; for (let k = 0; k < 1500 && !(g.mesh && g.ready && g.digits); k++) await wait(10); const s = g.mesh ? sum(g.mesh.geometry) : 'no body'; av.dispose(); return s; };
      for (const c of WHO) { const url = modelFor(c === 'tommy' ? TOMMY_DEF : SQUAD[c]).url, g = await fetchModel(url), one = await body(c), H = await g.__hands, H2 = await g.__hands2, two = await body(c); let src = null; g.scene.traverse(o => { if (o.isMesh && !src) src = o; });
        const spent = [H, H2].filter(Boolean).map(h => !!h.spent && !h.attrs), bytes = [H, H2].filter(h => h && h.attrs).reduce((n, h) => n + Object.values(h.attrs).reduce((m, a) => m + a.arr.byteLength, 0), 0);
        if (src.userData.rig) src.userData.rig = { ...src.userData.rig };      // (a rig nobody's made a shape for: the kept one's lost)
        const three = await body(c); out.push({ c, one, two, three, files: spent.length, spent: spent.filter(Boolean).length, left: bytes }); } return out; }, WHO);
    const bad = (f) => R.filter(f).map(r => r.c).join(', '); console.log(`  onecopy hands: ${R.length} people, files let go of ${R.reduce((n, r) => n + r.spent, 0)} of ${R.reduce((n, r) => n + r.files, 0)}, second body the same ${R.filter(r => r.one === r.two).length}, made again from the file the same ${R.filter(r => r.two === r.three).length}; ${said.length} notes ${said[0] || ''}`);
    C.ok(R.every(r => r.files), `no hands file at all: ${bad(r => !r.files)}`); C.ok(!bad(r => r.spent < r.files), `the file's lists still held once the shape's made: ${bad(r => r.spent < r.files)}`); C.ok(!bad(r => r.one !== r.two || /no body/.test(r.one)), `the second body isn't the first: ${bad(r => r.one !== r.two)}`);
    C.ok(!bad(r => r.two !== r.three), `made again from the file, not the same: ${bad(r => r.two !== r.three)}`); C.ok(!said.length, `the game made hands itself: ${said.slice(0, 3).join(' | ')}`); C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.context().close(); },
};
export default async () => { const C = checker('onecopy'), b = await launch(); try { for (const k of (process.env.OC || 'hands').split(',')) await DO[k](C, b); } finally { await b.close(); } return C.fails; };
