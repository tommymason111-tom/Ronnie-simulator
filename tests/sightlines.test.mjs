// WHAT CAN BE SEEN FROM WHERE (js/levels/sightlines.js): each draw of the pub leaves out whatever of the outdoors can't be
// seen from inside its rooms (and of its rooms from outside) through its openings. That must never change the picture:
// from a sweep of spots (every room, the garden, the car park, at eye height and up where a camera behind you goes),
// looking every way (and up into the roof lantern), the picture with it on is the very picture with it off, and it
// leaves out a good share of the level's triangles. SIGHT_STEP (metres between spots, 5), SIGHT_YAWS (6), SIGHT_OUT=dir
// (the first few pictures that differ, on and off side by side). The rows of one thing it sends one by one (the bulbs,
// the bottles) are checked the same way: off, every one of them is drawn
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('sightlines'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    const r = await p.evaluate(async ({ STEP, YAWS, OUT }) => {
      RS.renderer.setAnimationLoop(null); for (let i = 0; i < 10; i++) RS.sim(1 / 30);
      const t0 = performance.now(); performance.now = () => t0;      // (the hedges' breeze: the same in both pictures)
      const T = RS.THREE, R = RS.renderer, room = RS.room, SL = room.sightlines; if (!SL) return { none: true };
      R.info.autoReset = true;
      const W = 130, H = 282, rt = new T.WebGLRenderTarget(W, H), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
      const cam = new T.PerspectiveCamera(100, W / H, 0.05, 300), nav = room.nav, bd = room.bounds;
      const shot = (buf) => { R.setRenderTarget(rt); R.render(RS.scene, cam); R.setRenderTarget(null); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); return R.info.render.triangles; };
      const views = [], seen = new Set();
      for (let x = bd.x0 + STEP / 2; x < bd.x1; x += STEP) for (let z = bd.z0 + STEP / 2; z < bd.z1; z += STEP) {
        const k = nav.nearestFree(x, z); if (k == null || k < 0 || seen.has(k)) continue; seen.add(k);
        const c = nav.center(k); if (Math.hypot(c.x - x, c.y - z) > STEP * 0.7) continue;
        const f = room.floorAt ? room.floorAt(c.x, c.y) : 0;
        for (const [dy, pitch] of [[1.6, -0.12], [2.55, -0.35]]) for (let i = 0; i < YAWS; i++) views.push([c.x, f + dy, c.y, (i + (dy > 2 ? 0.5 : 0)) / YAWS * Math.PI * 2, pitch]);
        if (SL.where(c.x, f + 1.6, c.y) === 'I') views.push([c.x, f + 1.6, c.y, 0, 1.25]);      // (and up: the ceiling, the roof lantern)
      }
      let compared = 0, bad = 0, triOn = 0, triOff = 0; const fails = [], pics = [], at = { I: 0, X: 0, A: 0 };
      // (and between draws the whole level is back: nothing left hidden, every row whole, so a ray or a test from anywhere
      // finds every piece; the map audit found the restaurant's chairs missing because of where the last draw looked from)
      const keep = []; RS.scene.traverse(o => { if (o.isMesh && !(o.parent && o.parent.isLOD) && o.name !== 'food batch') keep.push([o, o.visible]); });      // (the food's own batches come and go as it's drawn)
      let leftOut = 0; const leftWhat = [];
      const whole = () => { for (const [o, v] of keep) if (o.visible !== v) { leftOut++; if (leftWhat.length < 4 && !leftWhat.includes(`${o.name || o.type} left hidden`)) leftWhat.push(`${o.name || o.type} left hidden`); o.visible = v; }
        for (const f of SL.fine) if (f.o.count !== f.n || f.o.instanceMatrix.array !== f.M) { leftOut++; if (leftWhat.length < 4) leftWhat.push(`${f.o.name || 'a row'}: ${f.o.count} of ${f.n} left`); } };
      // (a view that differs is looked at again, pixel by pixel: drawn with every piece in a flat colour of its own, then as
      // its distance from the eye, from the depth it wrote. A pixel only counts where what shows with the sightlines off was
      // drawn somewhere that piece is. SwiftShader, the software renderer the tests draw with, now and then writes a
      // needle-thin triangle far in front of where it is (2.31.260: specks of the garden, 13 m away, written 0.2 m from the
      // eye over the gambling room's back wall, the edge of a board 14 mm thick), or as garbage: black, with a depth of 0
      // (2.31.276: 19 pixels of the same wall, from 2.55 m up). A graphics chip doesn't: a pixel it fills is inside the triangle)
      let ms = null, nm = null, idM = null, zM = null, specks = 0; const ID = new Uint8Array(W * H * 4), D = new Uint8Array(W * H * 4), _v = new T.Vector3(), _bx = new T.Box3(), fwd = new T.Vector3();
      const real = (px) => { if (R.capabilities.logarithmicDepthBuffer || R.capabilities.reverseDepthBuffer) return px.length;
        if (!ms) { ms = []; nm = []; RS.scene.traverse(o => { if (o.isMesh) ms.push(o); else if (o.isPoints || o.isLine || o.isSprite) nm.push(o); });
          idM = ms.map((o, i) => { const m0 = Array.isArray(o.material) ? o.material[0] : o.material, id = i + 1;
            const m = new T.MeshBasicMaterial({ color: new T.Color().setRGB((id & 255) / 255, (id >> 8 & 255) / 255, (id >> 16 & 255) / 255, T.LinearSRGBColorSpace), side: m0.side, fog: false, toneMapped: false });
            m.visible = !m0.transparent && m0.visible !== false;      // (glass and the like left out: the pixel behind it is what counts)
            m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); }; m.customProgramCacheKey = () => 'sl-id'; return m; });
          zM = [0, 1, 2].map(side => { const m = new T.MeshBasicMaterial({ side, fog: false, toneMapped: false });
            // (the distance the depth test went by, from the depth it wrote: a speck's is wrong there, not always in its colours)
            const nf = (cam.near * cam.far).toFixed(4), f = cam.far.toFixed(4), fn = (cam.far - cam.near).toFixed(4);
            m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { float e = ${nf} / (${f} - gl_FragCoord.z * ${fn}); uint u = uint(clamp(e, 0.0, 16000.0) * 1000.0); gl_FragColor = vec4(float(u & 255u), float((u >> 8) & 255u), float((u >> 16) & 255u), 255.0) / 255.0; }`); };
            m.customProgramCacheKey = () => 'sl-eye'; return m; }); }
        // (anything not a mesh, a sprite or a line, left out: its own colours would read as a piece, or a distance. And the sky
        // white: no piece, and as far as can be)
        const mats = ms.map(o => o.material), vis = nm.map(o => o.visible), bg = RS.scene.background; SL.off = true; for (const o of nm) o.visible = false; RS.scene.background = new T.Color(1, 1, 1);
        ms.forEach((o, i) => { o.material = idM[i]; }); shot(ID);
        ms.forEach((o, i) => { o.material = idM[i].visible ? zM[idM[i].side] : idM[i]; }); shot(D);
        ms.forEach((o, i) => { o.material = mats[i]; }); nm.forEach((o, i) => { o.visible = vis[i]; }); RS.scene.background = bg; SL.off = false;
        cam.getWorldDirection(fwd); let n = 0;
        for (const i of px) { const o = ms[(ID[i] | ID[i + 1] << 8 | ID[i + 2] << 16) - 1], d = (D[i] | D[i + 1] << 8 | D[i + 2] << 16) / 1000;
          if (d < cam.near / 2) continue;      // (a speck: drawn nearer than anything can be)
          let box = null; try { box = !o || o.isSkinnedMesh ? null : o.isInstancedMesh ? (o.computeBoundingBox(), o.boundingBox) : o.geometry.boundingBox; } catch (e) { box = null; }
          if (box) { const u = (i >> 2) % W, v = Math.floor((i >> 2) / W);      // (the point it was drawn at: along that pixel's ray, at that distance)
            _v.set((u + 0.5) / W * 2 - 1, (v + 0.5) / H * 2 - 1, 0.5).unproject(cam).sub(cam.position).normalize(); _v.multiplyScalar(d / _v.dot(fwd)).add(cam.position);
            if (!_bx.copy(box).applyMatrix4(o.matrixWorld).expandByScalar(0.1).containsPoint(_v)) continue; }      // (a speck: nowhere near that piece)
          n++; }
        return n; };
      for (const [x, y, z, yaw, pitch] of views) {
        cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld();
        SL.off = false; const on = shot(B); triOn += on; at[SL.where(x, y, z)]++; whole();
        if (!SL.hid && !SL.fineCut) { triOff += on; continue; }
        SL.off = true; triOff += shot(A); SL.off = false; compared++;
        const px = []; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 30) px.push(i);
        let diff = px.length; if (diff > W * H * 0.0005) { const n = real(px); specks += diff - n; diff = n; }
        if (diff > W * H * 0.0005) { bad++; if (fails.length < 12) fails.push(`(${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) looking ${Math.round(yaw * 180 / Math.PI)}° ${pitch > 0 ? 'up' : 'level'}: ${diff} pixels differ`);
          if (OUT && pics.length < 6) { const c = document.createElement('canvas'); c.width = W * 2; c.height = H; const g = c.getContext('2d');
            for (const [buf, ox] of [[A, 0], [B, W]]) { const im = g.createImageData(W, H); for (let yy = 0; yy < H; yy++) im.data.set(buf.subarray((H - 1 - yy) * W * 4, (H - yy) * W * 4), yy * W * 4); g.putImageData(im, ox, 0); }
            pics.push(c.toDataURL('image/png')); } }
      }
      rt.dispose(); SL.off = false; if (idM) { for (const m of idM) m.dispose(); for (const m of zM) m.dispose(); }
      return { views: views.length, compared, bad, fails, triOn, triOff, pics, at, leftOut, leftWhat, specks };
    }, { STEP: +(process.env.SIGHT_STEP || 5), YAWS: +(process.env.SIGHT_YAWS || 6), OUT: !!process.env.SIGHT_OUT });
    if (r.none) { C.ok(false, 'the pub has no sightlines'); return C.fails; }
    if (process.env.SIGHT_OUT) { fs.mkdirSync(process.env.SIGHT_OUT, { recursive: true }); r.pics.forEach((u, i) => fs.writeFileSync(`${process.env.SIGHT_OUT}/diff${i}.png`, Buffer.from(u.split(',')[1], 'base64'))); }
    const saved = 1 - r.triOn / r.triOff;
    console.log(`  sightlines: ${r.views} views (${r.at.I} in a room, ${r.at.X} out of doors, ${r.at.A} by an outside wall), ${r.compared} with something left out, ${r.bad} different${r.specks ? ` (${r.specks} specks of the software renderer's not counted)` : ''}; ${(saved * 100).toFixed(0)}% of the triangles left out over the sweep`);
    for (const f of r.fails) console.log('   ', f);
    C.ok(r.bad === 0, `${r.bad} of ${r.compared} views look different with the sightlines on: ${r.fails.slice(0, 3).join(' | ')}`);
    C.ok(!r.leftOut, `${r.leftOut} times a piece was still left out after a draw: ${r.leftWhat.join(' | ')}`);
    C.ok(r.compared > r.views * 0.2, `only ${r.compared} of ${r.views} views left anything out`);
    C.ok(saved > 0.15, `only ${(saved * 100).toFixed(0)}% of the triangles left out over the sweep`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
  } finally { await b.close(); }
  return C.fails;
}
