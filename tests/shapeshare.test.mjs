// EACH CORNER KEPT ONCE, AND NOT ONE NUMBER DIFFERENT (js/geo.js shareCorners, 2026-12-23): the detailed shapes kept in ordinary memory list
// each corner once and say which each triangle uses (a quarter of the memory). On a plain page:
//   every food's close-up is kept that way; its bitten stages and far shapes come out the same, to the last bit, as the ones cut from the
//   same close-up opened out triangle by triangle, the way it was kept before
//   so are Ronnie's six belly looks (js/belly.js), skin and shirt
//   a shape with nothing to share is left as it was, and one shared keeps its triangles, their order and every number
import fs from 'fs';
import { launch, newPage, checker, ROOT } from './lib/game.mjs';

export default async function () {
  const C = checker('shapeshare'), b = await launch();
  try {
    const map = /<script type="importmap">[\s\S]*?<\/script>/.exec(fs.readFileSync(ROOT + '/index.html', 'utf8'))[0], p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route('**/plain.html', r => r.fulfill({ body: '<!doctype html><title>plain</title>' + map + '<p>nothing here', contentType: 'text/html' })); await p.goto('http://game.local/plain.html');
    const r = await p.evaluate(async () => {
      const F = await import('./js/foods.js'), G = await import('./js/geo.js'), { FOODS } = await import('./js/config.js'), T = await import('three'), bad = [], kinds = []; let was = 0, now = 0;
      const size = (g) => [...Object.values(g.attributes), g.index].reduce((n, a) => n + (a ? a.array.byteLength : 0), 0);
      const same = (x, y) => { const a = x.index ? x.toNonIndexed() : x, c = y.index ? y.toNonIndexed() : y, k = Object.keys(a.attributes); if (k.join() !== Object.keys(c.attributes).join()) return 'other lists';
        for (const n of k) { const u = new Uint32Array(a.attributes[n].array.slice().buffer), v = new Uint32Array(c.attributes[n].array.slice().buffer); if (u.length !== v.length) return n + ' ' + u.length + ' / ' + v.length; for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return n + ' differs at ' + i; } return ''; };
      const cut = (type, g, k, n) => { for (;;) { const r = F.biteGeo(type, g, k, n); if (r) return r; F.flushCuts(); } };
      // the sharing itself
      const g = G.merge([0, 1, 2].map(i => G.part(new T.SphereGeometry(1, 16, 12), 0x884422 * (i + 1), [i * 3, 0, 0]))), g0 = g.clone(); G.shareCorners(g); const d = same(g0, g); if (d) bad.push('spheres: ' + d); if (!g.index || size(g) > size(g0) * 0.5) bad.push('spheres not shared');
      const odd = G.part(new T.IcosahedronGeometry(1, 0), 0x123456), o0 = odd.clone(); odd.attributes.position.array.forEach((x, i, a) => { a[i] = x + i * 1e-3; }); G.shareCorners(odd); if (odd.index) bad.push('a shape with nothing the same was given a list'); if (!same(o0, odd)) bad.push('the check sees nothing');
      for (const type of Object.keys(FOODS)) { const D = FOODS[type]; if (D.drink || D.prop || D.poop) continue; let lod = null; new F.Item(type).obj.traverse(o => { if (o.isLOD && !lod) lod = o; }); if (!lod) continue;
        const hi = lod.levels[0].object.geometry, open = hi.toNonIndexed(); open.userData = hi.userData; kinds.push(type); now += size(hi); was += size(open);
        if (!hi.index || hi.attributes.position.count > hi.index.count * 0.5) bad.push(type + ': not kept once a corner');
        if (F.biteable(D) && ['burger', 'waffle', 'crisps', 'pizza', 'icecream', 'kebab'].includes(type)) for (let k = 1; k < D.bites; k++) { const w = same(cut(type, open, k, D.bites), cut(type, hi, k, D.bites)); if (w) bad.push(`${type} bite ${k}: ${w}`); } }
      const BL = new (await import('./js/belly.js')).Belly(); for (let st = 0; st < 6; st++) { BL.setStage(st); for (const k of ['skin', 'tee']) { const x = BL[k].geometry; if (!x.index || x.attributes.position.count > x.index.count * 0.5 || !(x.boundingSphere || (x.computeBoundingSphere(), x.boundingSphere)).radius) bad.push('belly look ' + st + ' ' + k + ': not kept once a corner'); } }
      return { bad, n: kinds.length, was: was / 1048576, now: now / 1048576 }; });
    console.log(`  shapeshare: ${r.n} foods' close-ups ${r.was.toFixed(0)}MB as triangles, ${r.now.toFixed(0)}MB each corner once`);
    C.ok(r.n >= 35, `only ${r.n} foods looked at`); for (const x of r.bad.slice(0, 8)) C.ok(false, x); C.ok(r.now < r.was * 0.35, `the close-ups are ${r.now.toFixed(0)}MB of ${r.was.toFixed(0)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
