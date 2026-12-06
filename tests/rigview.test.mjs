// DETAILED BODIES OUT OF VIEW (js/rig.js hookSkin / workSkin): a rigged body's skin bones, springs and face are worked
// out only when something is about to draw it. Checked on an upright phone with five rigged bodies round the camera:
//   - every body drawn (by the view, a scope's narrow view, a shadow) had its skin worked out that frame, from that
//     frame's pose: while the camera stands still, flicks round fast (4 turns a second) and snaps to a scope 25m off
//   - the ones behind the camera are not worked out (the saving); with the sun on, only for their shadow (no face, no
//     springs)
//   - coming back into view, a spring starts where the skin is (no jump)
//   - the skin bones' pictures for the graphics chip, made straight from their moves, match their world matrices
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('rigview'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); sessionStorage.removeItem('rs_rigall');
      const T = RS.THREE, R = RS.renderer, out = { stale: 0, drawn: 0, frames: 0 };
      const fw = new T.Vector3(RS.player.fwd.x, 0, RS.player.fwd.z).normalize(), side = new T.Vector3(-fw.z, 0, fw.x), eye = RS.player.head.clone(); eye.y = 1.6;
      const at = { front: fw.clone().multiplyScalar(4), far: fw.clone().multiplyScalar(25), behind: fw.clone().multiplyScalar(-5), sideBack: fw.clone().multiplyScalar(-3).addScaledVector(side, 4), edge: fw.clone().multiplyScalar(3).addScaledVector(side, 0.9) };
      const list = Object.entries(at).map(([k, d], i) => { const av = RS.net.makeAvatar({ id: 'rv' + i, name: k, char: i % 2 ? 'connor' : 'ethan' }); av.key = k; av.char = i % 2 ? 'connor' : 'ethan'; av.base = eye.clone().add(d); av.base.y = 0; return av; });
      for (let i = 0; i < 600 && !list.every(a => a.c.rag.mesh); i++) await new Promise(res => setTimeout(res, 50));
      out.rigged = list.map(a => !!(a.c.rag.rig && a.c.rag.rig.skin));
      // (the test's own note of every draw of a body, and its shadow: the skin must have been worked out by then)
      list.forEach(av => { const m = av.c.rag.mesh, k = av.c.rag.rig.skin, note = (sh) => { av.drawnN = k.simN; out.drawn++; if (k.dirty || (k.doneN !== k.simN && !(sh && k.cheapN === k.simN))) { out.stale++; (out.staleAt || (out.staleAt = [])).push(av.key + '@' + out.frames + (m.skeleton.__rigSkin ? '' : ' unhooked') + (k.dirty ? ' dirty' : ' done' + k.doneN + '/' + k.simN)); } };
        const ob = m.onBeforeRender, os = m.onBeforeShadow; m.onBeforeRender = function (...a) { const x = ob.apply(this, a); note(false); return x; }; m.onBeforeShadow = function (...a) { const x = os.apply(this, a); note(true); return x; }; m.castShadow = true; });      // (checked after the game's own hooks: it's what's drawn that counts)
      const sun = new T.DirectionalLight(0xffffff, 0.5); sun.castShadow = true; sun.position.copy(eye).add(new T.Vector3(3, 10, 2)); sun.target.position.copy(eye); RS.scene.add(sun, sun.target);
      const sm = R.shadowMap.enabled; R.shadowMap.enabled = true;
      const cam = new T.PerspectiveCamera(70, 390 / 844, 0.05, 200); cam.position.copy(eye);
      const look = (yaw, fov = 70) => { cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(eye.clone().addScaledVector(new T.Vector3(Math.cos(yaw) * fw.x - Math.sin(yaw) * fw.z, 0, Math.sin(yaw) * fw.x + Math.cos(yaw) * fw.z), 10)); cam.updateMatrixWorld(); };
      let t = 0; const dt = 1 / 60, rt = new T.WebGLRenderTarget(195, 422);
      const frame = (yaw, fov) => { RS.sim(dt, dt); t += dt;
        list.forEach(av => { const hh = av.base.clone(); hh.y = 1.62; hh.addScaledVector(side, Math.sin(t * 2) * 0.4);
          av.update(dt, { t: 'p', c: av.char, h: hh.toArray(), q: [0, 0, 0, 1], l: hh.clone().add(new T.Vector3(-0.2, -0.55, 0.1)).toArray(), rh: hh.clone().add(new T.Vector3(0.2, -0.55, 0.1)).toArray(), s: 1, st: 0, flat: 1 }); });
        look(yaw, fov); R.setRenderTarget(rt); R.render(RS.scene, cam); R.setRenderTarget(null);
        out.frames++; return list.map(av => av.c.rag.rig.skin.doneN === av.c.rag.rig.skin.simN); };
      // (the sun's shadow off for the still view: what's behind is then drawn by nothing)
      sun.castShadow = false;
      let w; for (let f = 0; f < 90; f++) w = frame(0);
      out.still = Object.fromEntries(list.map((av, i) => [av.key, w[i]]));
      // (the bone pictures as drawn, the skin bones' made straight from their moves (hookSkin), against the same from their
      // world matrices (written when asked for, as a point's place asks): the same to a hair, on a body walking off the origin)
      { const m = list[0].c.rag.mesh, sk = m.skeleton; frame(0); const M = sk.boneMatrices.slice(); m.getVertexPosition(0, new T.Vector3()); let d = 0; const mm = new T.Matrix4();
        sk.bones.forEach((bn, i) => { mm.multiplyMatrices(bn.matrixWorld, sk.boneInverses[i]); for (let q = 0; q < 16; q++) d = Math.max(d, Math.abs(mm.elements[q] - M[i * 16 + q])); });
        out.fused = { bones: sk.bones.length, diff: +d.toExponential(2) }; }
      // (the sun on, the view still: the ones behind cast a shadow only, so they're worked out without the face and springs)
      sun.castShadow = true; for (let f = 0; f < 20; f++) w = frame(0);
      out.shadowOnly = Object.fromEntries(list.map((av, i) => [av.key, w[i] ? 'full' : av.c.rag.rig.skin.cheapN === av.c.rag.rig.skin.simN ? 'shadow' : 'none']));
      for (let f = 0; f < 120; f++) frame(f / 60 * Math.PI * 8);             // a fast flick round, shadows on
      sun.castShadow = false; let scoped = 0, n = 0, nearOut = 0;
      for (let f = 0; f < 60; f++) { const ww = frame(0, 4); n++; if (ww[1]) scoped++; if (!ww[3]) nearOut++; }   // through a scope at the far one
      out.scope = { worked: scoped, of: n };
      for (let f = 0; f < 30; f++) frame(Math.PI);
      frame(0);
      const k = list[0].c.rag.rig.skin, sp = k.sp; let mx = 0; for (let s = 0; s < sp.f.length; s++) mx = Math.max(mx, Math.hypot(sp.x[s * 3] - sp.pt[s * 3], sp.x[s * 3 + 1] - sp.pt[s * 3 + 1], sp.x[s * 3 + 2] - sp.pt[s * 3 + 2]));
      out.backJump = +(mx * 1000).toFixed(2);
      R.shadowMap.enabled = sm; RS.scene.remove(sun, sun.target); rt.dispose(); list.forEach(av => av.remove && av.remove());
      return out;
    });
    console.log('  ' + JSON.stringify(r));
    C.ok(r.rigged && r.rigged.every(Boolean), `the five test bodies have detailed rigs (${JSON.stringify(r.rigged)})`);
    C.ok(r.drawn > 0 && r.stale === 0, `a body was drawn without its skin worked out that frame (${r.stale} of ${r.drawn} draws): it would show a stale pose`);
    C.ok(r.fused && r.fused.bones > 500 && r.fused.diff < 1e-4, `the skin bones' pictures as drawn match their world matrices (${JSON.stringify(r.fused)})`);
    C.ok(r.still && r.still.front && r.still.edge && r.still.far, `the bodies in view are worked out every frame (${JSON.stringify(r.still)})`);
    C.ok(r.still && !r.still.behind && !r.still.sideBack, `the bodies behind the camera are skipped (${JSON.stringify(r.still)})`);
    C.ok(r.shadowOnly && r.shadowOnly.front === 'full' && r.shadowOnly.far === 'full' && r.shadowOnly.behind === 'shadow', `with the sun on, the bodies in view are worked out in full and the one behind for its shadow alone (${JSON.stringify(r.shadowOnly)})`);
    C.ok(r.scope && r.scope.worked === r.scope.of, `through a scope the far body is worked out every frame (${JSON.stringify(r.scope)})`);
    C.ok(r.backJump <= 5, `coming back into view, a spring starts where the skin is (${r.backJump}mm off; at most 5)`);
    C.ok(!p.errors.length, `errors: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
