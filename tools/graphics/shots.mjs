// THE SAME SPOTS ON A MAP, IN ANY SKY (docs/graphics.md): pictures from a camera stood at a place, upright phone, each with what it took to draw; or a film of a walk.
//   node tools/graphics/shots.mjs shots <folder> <place> <sky,sky> [spot,spot]     SPOTS below; or a spot as x:y:z:tx:ty:tz[:fov]
//   node tools/graphics/shots.mjs film <file.mp4> <place> <sky> <seconds>          WALKS below
// W= H= DPR=: the page (390 844 2). MODE=: the mode. RUN=: code run in the page first. ROOT_=: another copy of the game (a worktree), for the picture before.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { pathToFileURL } from 'url';
const E = process.env, { launch, newPage, startGame } = await import(E.ROOT_ ? pathToFileURL(path.join(E.ROOT_, 'tests/lib/game.mjs')).href : '../../tests/lib/game.mjs');
export const SPOTS = {
  shop: { aisle: [-10.7, 1.6, 4.9, -11.2, 0.75, -3, 68], freezers: [-15.9, 1.6, -4.3, -16.1, 0.8, -12, 68], tills: [-1.2, 1.6, 4.6, -3.2, 0.75, 12.5, 68], front: [-13.9, 1.6, 6.9, -13.3, 0.75, 14, 68], park: [-2, 1.7, 27, 1, 2.1, 14, 68] },
  restaurant: { room: [-1, 1.6, 6, 1, 1, -4, 68], bar: [7.2, 1.6, 2.2, 10.4, 1.2, -4, 68], window: [-5, 1.6, 4.6, -6.4, 1.2, 8.9, 68], pass: [1.2, 1.6, -2.4, 0, 1.3, -6.2, 68] },
};
export const WALKS = { shop: [[12.9, 1.6, 10.2, 6, 1.1, 10.4], [6, 1.6, 10.4, 0, 1, 8], [-1, 1.6, 5.4, -3, 0.8, 12.5], [-6, 1.6, 4.5, -11.6, 0.9, 0], [-12, 1.6, 2.0, -11.6, 0.9, -8], [-11.8, 1.6, -6, -11.6, 1, -14]], restaurant: [] };
// (the kinds of weather, for a copy of the game that hasn't got them yet)
export const WX = { clear: {}, cloudy: { cloud: 0.5, wind: 0.2 }, overcast: { cloud: 1, dark: 0.3, wind: 0.2 }, rain: { cloud: 0.95, dark: 0.45, rain: 0.6, wind: 0.35 }, storm: { cloud: 1, dark: 0.8, rain: 1, wind: 0.8, bolt: 1 }, fog: { cloud: 0.6, dark: 0.15, fog: 1 } };
export const SKY = { sunny: ['clear', 0.42], golden: ['clear', 0.715], sunset: ['cloudy', 0.757], night: ['clear', 0.9], overcast: ['overcast', 0.5], rain: ['rain', 0.56], wetnight: ['rain', 0.88], storm: ['storm', 0.6], fog: ['fog', 0.3] };
if (process.argv[1] && process.argv[1].endsWith('graphics/shots.mjs')) {
  const [what, to, place, skies, which] = process.argv.slice(2), b = await launch(), t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  try {
    const p = await newPage(b, { width: +(E.W || 390), height: +(E.H || 844), mobile: +(E.W || 390) < 900, dsf: +(E.DPR || 2) }); if (E.SAY) p.on('console', m => console.log('  >', m.text().slice(0, 1500)));
    await startGame(p, { place, mode: E.MODE || 'roam', extra: E.EXTRA || '' }); say('in');
    await p.evaluate(([WX]) => { RS.renderer.setAnimationLoop(null); const W = window.__weather, T = RS.THREE, R = RS.renderer; for (const k in WX) if (!W.WEATHERS[k]) W.WEATHERS[k] = WX[k];
      const q = R.domElement, cam = window.__cam = new T.PerspectiveCamera(68, q.width / q.height, 0.05, 400); cam.rotation.order = 'YXZ'; RS.scene.add(cam);
      window.G2 = { sky(t, d, named) { this.named = named; if (!this.named) W.set(t, d); W.acc.flashT = -1; W.acc.flash = 0; RS.sim(0.1, 1 / 30); for (let i = 0; i < 4; i++) W.update(0.05, cam); W.acc.flash = 0; },
        look(x, y, z, a, b_, c, f = 68) { cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.fov = f; cam.updateProjectionMatrix(); cam.lookAt(a, b_, c); cam.updateMatrixWorld(true); },
        // (nobody stood right in front of the camera)
        hid: [], near(d) { for (const o of this.hid) o.visible = true; this.hid = []; const b = new T.Vector3(); RS.scene.traverse(o => { if (!o.isSkinnedMesh || !o.skeleton) return; b.setFromMatrixPosition(o.skeleton.bones[0].matrixWorld); if (Math.hypot(b.x - cam.position.x, b.z - cam.position.z) > d) return; let p = o; while (p.parent && p.parent !== RS.scene) p = p.parent; this.hid.push(p); }); RS.scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.frustumCulled === undefined) return; if (!o.geometry.boundingSphere || o.geometry.boundingSphere.radius > 0.6) return; b.setFromMatrixPosition(o.matrixWorld); if (o.matrixAutoUpdate && b.distanceTo(cam.position) < 2.1 && b.y > 0.3) { let p = o; while (p.parent && p.parent !== RS.scene) p = p.parent; this.hid.push(p); } }); this.hid = [...new Set(this.hid)].filter(o => o.visible && !o.getObjectByProperty('isCamera', true)); for (const o of this.hid) o.visible = false; },
        draw(dt = 0.033) { W.update(dt, cam); const u = RS.room.update, c0 = RS.room.camera; RS.room.camera = cam; try { u && u.call(RS.room, dt); } catch (e) {} RS.room.camera = c0; R.info.autoReset = false; R.info.reset(); R.render(RS.scene, cam); const n = [R.info.render.calls, R.info.render.triangles]; R.info.autoReset = true; return n; } }; }, [WX]);
    await p.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)),#mm-mini,#hud,#pause-btn,#fv{visibility:hidden!important}' });
    if (E.RUN) say(JSON.stringify(await p.evaluate(E.RUN)));
    if (what === 'shots') { fs.mkdirSync(to, { recursive: true });
      for (const s of skies.split(',')) { await p.evaluate(async ([t, d, n]) => { const W = window.__weather; if (W.setSky) W.setSky(n); G2.sky(t, d, !!W.setSky); W.update(0.02, null); if (W.shaded) await W.shaded; }, [...SKY[s], s]);
        for (const n of (which ? which.split(',') : Object.keys(SPOTS[place]))) { const v = n.includes(':') ? n.split(':').map(Number) : SPOTS[place][n]; const c = await p.evaluate((v) => { G2.look(...v); G2.near(2.3); G2.draw(); G2.draw(); const n = G2.draw(); return n; }, v);
          const f = path.join(to, `${place}-${n.replace(/:/g, '_')}-${s}.png`); await p.screenshot({ path: f, timeout: 60000 }); say(s, n, c[0], 'draws', c[1], 'triangles'); } } }
    else { const D = fs.mkdtempSync(path.join(os.tmpdir(), 'film')), W = WALKS[place], secs = +(which || 15), N = Math.round(secs * 30); await p.evaluate(async ([t, d, n]) => { const W = window.__weather; if (W.setSky) W.setSky(n); G2.sky(t, d, !!W.setSky); W.update(0.02, null); if (W.shaded) await W.shaded; }, [...SKY[skies], skies]); let md = 0, mt = 0;
      const cr = (a, b_, c, d, t) => 0.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t * t * t);
      for (let i = 0; i < N; i++) { const u = i / (N - 1) * (W.length - 1), k = Math.min(W.length - 2, Math.floor(u)), t = u - k, g = (j) => W[Math.max(0, Math.min(W.length - 1, j))], v = g(k).slice(0, 6).map((_, a) => cr(g(k - 1)[a], g(k)[a], g(k + 1)[a], g(k + 2)[a], t));
        const c = await p.evaluate((v) => { G2.look(...v); return G2.draw(); }, v); md = Math.max(md, c[0]); mt = Math.max(mt, c[1]); await p.screenshot({ path: path.join(D, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90, timeout: 60000 }); }
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(D, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', E.CRF || '26', '-pix_fmt', 'yuv420p', '-vf', 'scale=540:-2', '-movflags', '+faststart', to]); fs.rmSync(D, { recursive: true }); say(to, (fs.statSync(to).size / 1e6).toFixed(1) + ' MB, at most', md, 'draws', mt, 'triangles'); }
    if (p.errors.length) console.log('errors:', p.errors.slice(0, 4).join('\n').slice(0, 2500));
  } finally { await b.close(); }
}
