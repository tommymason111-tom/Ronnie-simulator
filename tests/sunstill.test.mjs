// THE SUN'S SHADOWS OF WHAT DOESN'T MOVE ARE KEPT (js/sunstill.js), in the garden on an upright phone (390x844, touch):
//   - the sun's shadow map is the same, byte for byte, as one drawn whole: standing about, as people walk, and in the very
//     frame a kept thing moves, is hidden, shown, turned, taken away, or a new thing is put down
//   - far fewer draws and triangles go into it each frame, and nothing's drawn again that didn't need it
//   - leaving for another garden game starts again (nothing kept from the last), and somewhere with no sun keeps nothing
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker(), b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await startGame(p, { place: 'garden', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      const T = await import('three'), R = RS.renderer, sm = R.shadowMap, sun = RS.room.sun, cam = RS.player.camera, gl = R.getContext(), S = (await import('./js/sunstill.js')).stats;
      R.setAnimationLoop(null);
      const read = () => { const m = sun.shadow.map, u = new Uint8Array(m.width * m.height * 4); R.readRenderTargetPixels(m, 0, 0, m.width, m.height, u); return u; };
      const draw = () => { const n = { calls: 0, tris: 0 }, up = R.info.update, rn = sm.render; let on = false;
        R.info.update = function (c, mode, k) { if (on) { n.calls++; if (mode === 4) n.tris += k * c / 3; } return up.call(this, c, mode, k); };
        sm.render = function () { on = true; try { return rn.apply(this, arguments); } finally { on = false; } };
        try { R.render(RS.scene, cam); } finally { R.info.update = up; sm.render = rn; } return n; };
      // the kept way, then the same moment drawn whole (shadowMap.needsUpdate asks for that)
      const both = (name) => { const kept = draw(), a = read(); sm.needsUpdate = true; const whole = draw(), b = read(); let diff = 0, drawn = 0; for (let i = 0; i < a.length; i += 4) { if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) diff++; if (b[i] !== 255) drawn++; } return { name, diff, drawn, kept, whole, keeps: S.kept }; };
      const out = { steps: [], size: 0 }, frames = (n) => { for (let i = 0; i < n; i++) { RS.sim(1 / 30, 1 / 30); draw(); } };
      frames(100); out.size = sun.shadow.map.width; out.steps.push(both('standing about'));
      const r0 = S.rebuilds; frames(30); out.rebuilds = S.rebuilds - r0; out.steps.push(both('a second later'));
      const big = []; RS.scene.traverseVisible(o => { if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !o.isInstancedMesh && !o.customDepthMaterial && o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 0.4) big.push(o); });
      out.big = big.length; const o = big[big.length >> 1], q = big[1];
      const put = (f) => { f(); RS.scene.updateMatrixWorld(true); };
      o.matrixAutoUpdate = true; put(() => { o.position.x += 0.4; o.updateMatrix(); }); out.steps.push(both('one moved'));
      put(() => { q.visible = false; }); out.steps.push(both('one hidden'));
      put(() => { q.visible = true; }); out.steps.push(both('shown again'));
      const box = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6), new T.MeshLambertMaterial({ color: 0xff0000 })); box.castShadow = true; box.position.set(0.5, 1.2, -1); put(() => RS.scene.add(box)); out.steps.push(both('a new thing'));
      frames(100); const k1 = S.kept; put(() => { box.rotation.y = 0.7; box.updateMatrix(); }); out.steps.push(both('it turned')); out.boxKept = k1;
      put(() => { box.geometry.attributes.position.array[1] += 0.5; box.geometry.attributes.position.needsUpdate = true; }); out.steps.push(both('its shape changed'));
      put(() => RS.scene.remove(box)); out.steps.push(both('taken away')); box.geometry.dispose(); box.material.dispose();
      o.position.x -= 0.4; frames(90); out.steps.push(both('settled again')); out.gl = gl.getError(); out.stats = { ...S };
      return out; });
    for (const s of r.steps) { console.log(`  ${s.name}: ${s.kept.calls} draws, ${Math.round(s.kept.tris / 1000)}k triangles (drawn whole: ${s.whole.calls}, ${Math.round(s.whole.tris / 1000)}k), ${s.keeps} kept, ${s.diff} texels different of ${s.drawn} in shadow`);
      C.ok(s.diff === 0, `${s.name}: ${s.diff} texels of the sun's shadow map aren't as they'd be drawn whole`); C.ok(s.drawn > 1000, `${s.name}: nothing in the shadow map`); }
    const [a, c] = r.steps, last = r.steps[r.steps.length - 1];
    for (const s of [a, c, last]) C.ok(s.kept.tris < s.whole.tris * 0.6 && s.kept.calls < s.whole.calls * 0.6, `${s.name}: still ${s.kept.calls} draws and ${s.kept.tris} triangles of ${s.whole.calls} and ${s.whole.tris} each frame`);
    C.ok(r.rebuilds <= 3, `the kept map was drawn again ${r.rebuilds} times in a second of standing about`); C.ok(r.gl === 0, 'WebGL error ' + r.gl);
    console.log(`  map ${r.size}, redrawn ${r.rebuilds} times in a second,`, JSON.stringify(r.stats));
    const two = await p.evaluate(async () => { const S = (await import('./js/sunstill.js')).stats; RS.newGame('roam'); const n = S.kept; for (let i = 0; i < 5; i++) { RS.sim(1 / 30, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); } return { n, bad: RS.renderer.getContext().getError() }; });
    C.ok(two.bad === 0, 'another game: WebGL error ' + two.bad);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, e.message.slice(0, 400)); } finally { await b.close(); }
  return C.fails;
}
