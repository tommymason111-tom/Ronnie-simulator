// THE QUICKER SUMS BEHIND A PLACE'S LOADING GIVE THE SAME ANSWERS as the plain ones they took over from (2.31.477): the box and
// sphere round a shape (js/fastbounds.js, against three.js's own way, written out here), the walking grid (js/nav.js, every
// cell against every blocker) and a part's surface tag (js/levels/surface.js). To the last bit. No drawing: a few seconds.
import { launch, newPage, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('loadsums'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route(/js\/main\.js/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
    await p.goto('http://game.local/index.html', { waitUntil: 'commit' }); await p.waitForFunction(() => document.querySelector('script[type=importmap]'));
    const r = await p.evaluate(async () => {
      const T = await import('three'); await import('./js/fastbounds.js'); const { NavGrid } = await import('./js/nav.js'), { tag } = await import('./js/levels/surface.js');
      let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, out = { box: 0, sphere: 0, nav: 0, cells: 0, free: 0, tag: 0, odd: 0 };
      const geo = (n, k) => { const g = new T.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = (R() - 0.5) * k; g.setAttribute('position', new T.BufferAttribute(a, 3)); return g; };
      for (let q = 0; q < 300; q++) { const g = geo(1 + Math.floor(R() * 200), 10 ** (Math.floor(R() * 6) - 3)), pos = g.attributes.position, box = new T.Box3().setFromBufferAttribute(pos), c = box.getCenter(new T.Vector3()), v = new T.Vector3(); let m = 0; for (let i = 0; i < pos.count; i++) m = Math.max(m, c.distanceToSquared(v.fromBufferAttribute(pos, i)));
        g.computeBoundingBox(); g.computeBoundingSphere(); if (!g.boundingBox.equals(box)) out.box++; if (!g.boundingSphere.center.equals(c) || g.boundingSphere.radius !== Math.sqrt(m)) out.sphere++; }
      // (the ones left to three.js: morphs, points sharing one list)
      { const g = geo(9, 1); g.morphAttributes.position = [new T.BufferAttribute(new Float32Array(27).fill(9), 3)]; g.computeBoundingBox(); if (g.boundingBox.max.x !== 9) out.odd++;
        const I = new T.InterleavedBuffer(new Float32Array([1, 2, 3, 99, 4, 5, 6, 99]), 4), h = new T.BufferGeometry(); h.setAttribute('position', new T.InterleavedBufferAttribute(I, 3, 0)); h.computeBoundingBox(); if (h.boundingBox.max.x !== 4 || h.boundingBox.min.z !== 3) out.odd++; }
      for (let q = 0; q < 60; q++) { const B = { x0: -R() * 20, x1: R() * 20 + 1, z0: -R() * 20, z1: R() * 20 + 1 }, cell = 0.3, pad = 0.28, blockers = Array.from({ length: 60 }, () => { const x = (R() - 0.5) * 50, z = (R() - 0.5) * 50; return { x0: x, x1: x + R() * 4, z0: z, z1: z + R() * 4, ...(R() < 0.2 ? { pad: 0.05 } : {}) }; });
        // (some lying exactly on the grid's lines, where a cell's in or out by a hair)
        for (let i = 0; i < 10; i++) { const x = B.x0 + (Math.floor(R() * 60) + 0.5) * cell + pad, z = B.z0 + (Math.floor(R() * 60) + 0.5) * cell - pad; blockers.push({ x0: x, x1: x + 0.6, z0: z - 0.6, z1: z }); }
        const n = new NavGrid({ bounds: B, blockers }); let k = 0;
        for (let j = 0; j < n.nz; j++) for (let i = 0; i < n.nx; i++, k++) { const x = B.x0 + (i + 0.5) * cell, z = B.z0 + (j + 0.5) * cell; let ok = x > B.x0 + pad && x < B.x1 - pad && z > B.z0 + pad && z < B.z1 - pad;
          if (ok) for (const w of blockers) { const u = w.pad ?? pad; if (x > w.x0 - u && x < w.x1 + u && z > w.z0 - u && z < w.z1 + u) { ok = false; break; } }
          out.cells++; if (ok) out.free++; if (n.free[k] !== (ok ? 1 : 0)) out.nav++; } }
      for (let q = 0; q < 100; q++) { const g = geo(3 + Math.floor(R() * 40), 1), kind = Math.floor(R() * 8), gl = R(), d = new T.Vector3(R() - 0.5, R(), R() - 0.5).normalize(); tag(g, kind, gl, d);
        const u = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127), w = d.clone().normalize(), want = [u(kind / 8), u(gl), u(w.x), u(w.z)], a = g.attributes.surf.array; for (let i = 0; i < a.length; i++) if (a[i] !== want[i & 3]) { out.tag++; break; } }
      return out; });
    console.log('  ' + JSON.stringify(r));
    C.ok(!r.box && !r.sphere && !r.odd, `the box or sphere round a shape came out different: ${r.box} boxes, ${r.sphere} spheres of 300, ${r.odd} of the odd ones`);
    C.ok(r.cells > 20000 && r.free > 1000 && !r.nav, `the walking grid: ${r.nav} of ${r.cells} cells different (${r.free} free)`);
    C.ok(!r.tag, `${r.tag} of 100 surface tags different`);
  } finally { await b.close(); }
  return C.fails;
}
