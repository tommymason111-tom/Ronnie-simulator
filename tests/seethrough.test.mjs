// NO SEE-THROUGH FOOD: every food (close-up and far-away shapes, whole and after every bite) is drawn from 14 angles
// with its outside in grey and the inside of its skin (the back of every face) in a flag colour, pushed a touch
// further away so a face's own front always wins. On a solid food the inside of the skin is always hidden behind its
// outside, so the flag colour never shows. It shows when something is see-through: a face pointing the wrong way
// (inside-out normals), a hole in the skin, a one-sided sheet seen from behind (cheese, lettuce, a wrapper), or a bite
// that opens the food into a hollow shell. Those are the cases where you'd see a hidden part (the sesame seeds through
// the bottom of the bun) or straight through to the other side.
// on an upright phone (390x844). SEE_SHOTS=<dir> saves the worst view of each failing shape.
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import fs from 'node:fs';

const MAX = 6;      // flag pixels allowed in one 192px view (a pixel or two along a sharp edge is rasterising, not a hole)

export default async function () {
  const C = checker('seethrough'), b = await launch(), shots = process.env.SEE_SHOTS;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async (wantShots) => { RS.renderer.setAnimationLoop(null); const { FOODS } = await import('/js/config.js'), { flushCuts } = await import('/js/foods.js');
      const T = RS.THREE, R = RS.renderer, N = 192, rt = new T.WebGLRenderTarget(N, N), buf = new Uint8Array(N * N * 4);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.001, 10);
      const front = new T.MeshBasicMaterial({ color: 0x808080 }), back = new T.MeshBasicMaterial({ color: 0xff00ff, side: T.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 });
      const A = new T.Mesh(undefined, front), B = new T.Mesh(undefined, back); A.renderOrder = 0; B.renderOrder = 1; scene.add(A, B);
      const dirs = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const n = Math.abs(x) + Math.abs(y) + Math.abs(z); if (n === 1 || n === 3) dirs.push(new T.Vector3(x, y, z).normalize()); }
      const V = new T.Vector3(0, -50, 0), out = {};
      const view = (geo, d) => { if (!geo.boundingSphere) geo.computeBoundingSphere(); const s = geo.boundingSphere;
        cam.position.copy(s.center).addScaledVector(d, s.radius / Math.sin(15 * Math.PI / 180) * 1.05); cam.up.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0); cam.lookAt(s.center);
        cam.near = s.radius * 0.5; cam.far = s.radius * 10; cam.updateProjectionMatrix();
        R.setRenderTarget(rt); R.setClearColor(0x000000, 1); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, buf); R.setRenderTarget(null);
        let flag = 0, food = 0; for (let i = 0; i < buf.length; i += 4) { if (buf[i] > 200 && buf[i + 1] < 60 && buf[i + 2] > 200) flag++; if (buf[i] || buf[i + 1] || buf[i + 2]) food++; }
        return [flag, food]; };
      const png = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
        for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); g.putImageData(im, 0, 0); return c.toDataURL(); };
      for (const [type, def] of Object.entries(FOODS)) {
        if (def.prop || def.drink || def.poop) continue;
        const it = RS.items.spawn(type, V); flushCuts(); const lod = it.obj.children.find(c => c.isLOD), levels = lod ? lod.levels.map(l => l.object) : []; if (!lod) it.obj.traverse(o => { if (o.isMesh) levels.push(o); });
        const stages = def.bites >= 2 && it.shapes.length ? def.bites : 1;
        for (let k = 0; k < stages; k++) { if (stages > 1) { it.setBites(def.bites - k); flushCuts(); }
          levels.forEach((m, l) => { if (!m.isMesh || !m.geometry) return; A.geometry = B.geometry = m.geometry; let worst = 0, wi = 0, food = 0;
            dirs.forEach((d, i) => { const [f, n] = view(m.geometry, d); food = Math.max(food, n); if (f > worst) { worst = f; wi = i; } });
            const key = `${type} ${l ? 'far' : 'close'} bite${k}`; out[key] = { worst, food, dir: dirs[wi].toArray().map(v => +v.toFixed(2)) };
            if (wantShots && worst) { view(m.geometry, dirs[wi]); out[key].png = png(); } }); }
        if (stages > 1) it.setBites(def.bites); RS.items.remove(it);
      }
      rt.dispose(); return out; }, !!shots);
    const keys = Object.keys(r), bad = keys.filter(k => r[k].worst > MAX);
    console.log(`  seethrough: ${keys.length} shapes x 14 views; flagged: ${bad.length ? bad.map(k => `${k} ${r[k].worst}px`).join(', ') : 'none'}`);
    C.ok(keys.length >= 80, `only ${keys.length} food shapes checked`);
    C.ok(keys.every(k => r[k].food > 200), 'a food drew nothing: ' + keys.filter(k => r[k].food <= 200).join(', '));
    for (const k of bad) C.ok(false, `${k}: ${r[k].worst} see-through pixels (from ${r[k].dir})`);
    if (shots) { fs.mkdirSync(shots, { recursive: true }); for (const k of keys) if (r[k].png) fs.writeFileSync(`${shots}/${k.replace(/ /g, '_')}.png`, Buffer.from(r[k].png.split(',')[1], 'base64')); }
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 4).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 300)); }
  await b.close(); return C.fails;
}
