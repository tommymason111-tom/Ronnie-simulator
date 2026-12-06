// LA GRANDE PORTION'S SIGNS (js/levels/restsign.js), every one, on an upright phone (390x844). For each sign the level
// lists in room.signBoards:
//   fit      its words fit whole at one size you can read: no word split or cut off, never smaller than its style's least
//   clear    nothing stands in front of its words (a straight-on look at the words' box from 0.6m out sees only them)
//   on       the lettering is on something (its board, plate, card, page: right behind it, over all of the words' box)
//   fixed    a sign on a wall is on the wall (the wall right behind its back, over all of it); one hung on rods: each rod
//            meets the ceiling
// The looks are tiny orthographic renders of the level's own triangles, with everything drawn as it is (one side or two),
// people, glows and glass hidden. SIGNS=text,... checks only the signs whose words contain one of those.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('restsigns'), b = await launch(), only = (process.env.SIGNS || '').split(',').filter(Boolean);
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'restaurant', mode: 'roam', dev: true });
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.5, 1 / 30); });
    const res = await p.evaluate((only) => {
      const T = RS.THREE, R = RS.renderer, S = RS.scene, out = { n: 0, styles: {}, fails: [] };
      const list = (RS.room.signBoards || []).filter(s => !only.length || only.some(t => s.text.toUpperCase().includes(t.toUpperCase())));
      out.n = list.length;
      // draw every solid thing plain white, each with its own sides; hide people, glows, glass, sprites
      const W = { [T.FrontSide]: new T.MeshBasicMaterial({ side: T.FrontSide }), [T.BackSide]: new T.MeshBasicMaterial({ side: T.BackSide }), [T.DoubleSide]: new T.MeshBasicMaterial({ side: T.DoubleSide }) };
      const undo = [];
      S.traverse(o => {
        if (!o.visible) return;
        const m = o.material, see = (mm) => mm && mm.transparent && mm.depthWrite === false;
        if (o.isSkinnedMesh || o.isPoints || o.isSprite || o.isLine || (m && (Array.isArray(m) ? m.every(see) : see(m)))) { o.visible = false; undo.push(() => { o.visible = true; }); return; }
        if (o.isMesh) { o.material = Array.isArray(m) ? m.map(mm => W[mm.side] || W[T.FrontSide]) : (W[m.side] || W[T.FrontSide]); undo.push(() => { o.material = m; }); }
      });
      const bg = S.background, fog = S.fog, cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(); S.background = null; S.fog = null; R.setClearColor(0x000000, 0);
      const N = 40, rt = new T.WebGLRenderTarget(N, N), px = new Uint8Array(N * N * 4), V = (a) => new T.Vector3(...a);
      // the share of a w x h window (centred at pos, looking along dir, up) that has something in it between near and far
      const look = (pos, dir, up, w, h, near, far) => {
        const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, near, far);
        cam.position.copy(pos); cam.up.copy(up); cam.lookAt(pos.clone().add(dir)); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        R.setRenderTarget(rt); R.clear(); R.render(S, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null);
        let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) n++; return n / (N * N);
      };
      for (const s of list) {
        const tag = `"${s.text.slice(0, 48)}" (${s.style}, ${s.face.map(v => v.toFixed(2)).join(', ')})`, bad = (what) => out.fails.push(`${what}: ${tag}`);
        out.styles[s.style] = (out.styles[s.style] || 0) + 1;
        // fit
        if (!s.fit || !s.fit.ok) bad(`the words don't fit whole (${s.fit ? s.fit.lines.join(' / ') : 'no fit'})`);
        else if (s.fit.em < s.fit.min - 1e-9) bad(`letters ${(s.fit.em * 1000).toFixed(1)}mm, under the ${(s.fit.min * 1000).toFixed(1)}mm least`);
        const f = V(s.face), n = V(s.n).normalize(), Y = new T.Vector3(0, 1, 0), up = Y.clone().sub(n.clone().multiplyScalar(n.dot(Y))).normalize();
        const [bw, bh] = s.box || [s.w * 0.8, s.h * 0.8];
        if (!(bw > 0 && bh > 0)) { bad('the words have no room on it'); continue; }
        // clear: from 0.6m out, nothing nearer than the lettering
        const cl = look(f.clone().addScaledVector(n, 0.6), n.clone().negate(), up, bw, bh, 0.001, 0.6 - 0.002);
        if (cl > 0) bad(`${(cl * 100).toFixed(0)}% of its words hidden by something in front`);
        // on: right behind the lettering, all over its box (from a hair behind the letters, back 1cm)
        const on = look(f.clone().addScaledVector(n, -0.00004), n.clone().negate(), up, bw, bh, 0.000001, 0.01);
        if (on < 0.98) bad(`its lettering hangs in the air (${(on * 100).toFixed(0)}% of it on something)`);
        // fixed: on the wall (from just inside its back, the wall within 3mm, all over its box)
        if (!s.bare && s.mount !== 'stands' && s.mount !== 'rods' && s.style !== 'badge') {
          const fx = look(f.clone().addScaledVector(n, -(s.lz - 0.00004)), n.clone().negate(), up, bw, bh, 0.000001, 0.003);
          if (fx < 0.98) bad(`its back isn't on the wall (${(fx * 100).toFixed(0)}% of it is)`);
        }
        if (s.mount === 'rods') for (const r of s.rods || []) {
          const top = look(V(r).add(new T.Vector3(0, -0.002, 0)), Y, new T.Vector3(0, 0, 1), 0.01, 0.01, 0.000001, 0.006);
          if (top < 0.98) bad(`a rod at ${r.map(v => v.toFixed(2)).join(', ')} doesn't reach the ceiling`);
        }
      }
      for (const u of undo) u(); S.background = bg; S.fog = fog; R.setClearColor(cc, ca); rt.dispose();
      return out;
    }, only);
    console.log(`  ${res.n} signs (${Object.entries(res.styles).map(([k, v]) => `${v} ${k}`).join(', ')}), ${res.fails.length} problems`);
    C.ok(res.n >= (only.length ? 1 : 30), `only ${res.n} signs listed in room.signBoards: the test isn't testing anything`);
    for (const f of res.fails) C.ok(false, f);
    C.ok(!p.errors.length, 'errors ' + p.errors.slice(0, 2).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
