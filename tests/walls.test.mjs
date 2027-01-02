// WALLS HIDE WHAT'S BEHIND THEM (js/levels/walls.js): that must never change the picture. In each place, from spots picked at
// random (seeded: where people walk, and anywhere else, in a wall or up in the air too; knocked down, crouched, standing, on a table,
// a huge Ronnie, a camera behind him; zoomed in and wide; looking any way), the picture with it on is the picture with it
// off, all but a few edge pixels. And: it leaves out a good share; anything that's moved, or a row with one of it moved, is
// looked at where it is now; a piece of the level itself moved, and its walls hide nothing more; a flat camera and the sun's shadows are given everything; the walls it goes by are still the
// ones that were tried (tools/walls.mjs). WALLS=pub,shop (places: all four), SEED (1), EYES (30 a place), WALLS_OUT=dir (the four pictures that differ the most, off and on side by side)
import fs from 'fs';
import { launch, newPage, startGame, checker } from './lib/game.mjs';
import { WALLCHECK } from './lib/wallcheck.mjs';
const PLACES = (process.env.WALLS || 'pub,shop,garden,restaurant').split(',');

// (looked from every time: where it once went wrong. The pub through the kitchen's door: its far wall was left out by the pub's own rule for the restaurant (pub.js west), bottles and sky in its place; and through a gap by the restaurant's entrance)
const SEEN = { pub: [[-4.15, 1.25, 0.25, 1.318, 0.09, 95], [-8, 1.6, 0.75, 1.57, 0.134, 50], [-36.274, 0.12, -19.06, 4.587, 0.107, 95]] };

export default async function () {
  const C = checker('walls');
  for (const place of PLACES) { const b = await launch();
    try {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript({ content: WALLCHECK }); await startGame(p, { place, mode: place === 'restaurant' ? 'date' : 'roam' });
      const r = await p.evaluate(async ({ SEED, EYES, OUT, FIXED }) => {
        RS.renderer.setAnimationLoop(null); for (let i = 0; i < 6; i++) RS.sim(1 / 30); const T = RS.THREE, R = RS.renderer, S = RS.scene, room = RS.room, W = room.walls; if (!W) return { none: true }; RS.draw();
        const now = performance.now, t0 = performance.now(), W0 = 156, H0 = 338, chk = __wallcheck(RS, W0, H0), cam = chk.cam, rt = new T.WebGLRenderTarget(W0, H0), A = new Uint8Array(W0 * H0 * 4), B = new Uint8Array(W0 * H0 * 4), A2 = new Uint8Array(W0 * H0 * 4), B2 = new Uint8Array(W0 * H0 * 4), { PROVEN } = await import('./js/levels/wallsproven.js');
        let a = SEED * 7919 >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (l) => l[Math.floor(rnd() * l.length)];
        const out = { eyes: 0, compared: 0, on: 0, off: 0, bad: 0, fails: [], pics: [], worst: 0, slips: 0, proven: (PROVEN[room.placeId] || '').split(' ').filter(Boolean).length, used: W.faces.length }, nav = room.nav, bd = room.bounds, shut = { autoUpdate: false };
        performance.now = () => t0;      // (a breeze, a flicker: the same in both pictures)
        const shot = (buf) => { R.setRenderTarget(rt); R.info.autoReset = true; R.render(S, cam); R.setRenderTarget(null); R.readRenderTargetPixels(rt, 0, 0, W0, H0, buf); return R.info.render.triangles; }; R.shadowMap.autoUpdate = false;
        for (let i = 0; i < EYES; i++) { let x = bd.x0 + rnd() * (bd.x1 - bd.x0), z = bd.z0 + rnd() * (bd.z1 - bd.z0); if (rnd() < 0.75 && nav) { const k = nav.nearestFree(x, z); if (k != null && k >= 0) { const c = nav.center(k); x = c.x; z = c.y; } } else if (rnd() < 0.3) { x += (rnd() - 0.5) * 30; z += (rnd() - 0.5) * 30; }
          let y = (room.floorAt ? room.floorAt(x, z) || 0 : 0) + pick([0.12, 0.45, 0.9, 1.25, 1.6, 1.6, 1.6, 2.1, 2.55, 3.3, 4.4]), yaw = rnd() * Math.PI * 2, pitch = (rnd() - 0.6) * 0.8; cam.fov = pick([25, 60, 78, 95]); if (FIXED[i]) [x, y, z, yaw, pitch, cam.fov] = FIXED[i]; cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          W.off = false; const on = shot(B); W.off = true; const off = shot(A); W.off = false; out.eyes++; out.on += on; out.off += off; if (on === off) continue; out.compared++;
          let px = []; for (let j = 0; j < A.length; j += 4) if (Math.abs(A[j] - B[j]) + Math.abs(A[j + 1] - B[j + 1]) + Math.abs(A[j + 2] - B[j + 2]) > 30) px.push(j >> 2); if (!px.length) continue;
          // (the software drawer's own specks, not a hole in a wall: lib/wallcheck.mjs)
          chk.clear(); chk.mark(null); chk.shows(W.faces.map((_, j) => j)); px = px.filter(j => chk.mask[j] !== 1); if (!px.length) continue;
          // (and the ones it doesn't put in the same place twice: looked at forty times closer, where its slips are forty times smaller. A hole's still there)
          const some = px.filter((_, k) => k % Math.ceil(px.length / 24) === 0), real = some.filter(j => { cam.setViewOffset(W0 * 40, H0 * 40, (j % W0) * 40 + 20 - W0 / 2, (H0 - 1 - (j / W0 | 0)) * 40 + 20 - H0 / 2, W0, H0); W.off = false; shot(B2); W.off = true; shot(A2); W.off = false; let n = 0; for (let y = H0 / 2 - 20; y < H0 / 2 + 20; y++) for (let x = W0 / 2 - 20; x < W0 / 2 + 20; x++) { const q = (y * W0 + x) * 4; if (Math.abs(A2[q] - B2[q]) + Math.abs(A2[q + 1] - B2[q + 1]) + Math.abs(A2[q + 2] - B2[q + 2]) > 30) n++; } return n > 32; }); cam.clearViewOffset(); out.slips += some.length - real.length; if (!real.length) continue;
          px = px.slice(0, Math.ceil(px.length * real.length / some.length)); out.worst = Math.max(out.worst, px.length);
          const say = `(${x.toFixed(3)}, ${y.toFixed(3)}, ${z.toFixed(3)}) looking ${Math.round(cam.rotation.y * 180 / Math.PI)}° (${cam.rotation.y.toFixed(3)}, ${cam.rotation.x.toFixed(3)}), ${cam.fov}° wide: ${px.length} pixels differ`; if (px.length > W0 * H0 * 0.0005) { out.bad++; if (out.fails.length < 8) out.fails.push(say); }
          if (OUT && (out.pics.length < 4 || px.length > out.pics[3].n)) { const c = document.createElement('canvas'); c.width = W0 * 2; c.height = H0; const g = c.getContext('2d'); for (const [q, ox] of [[A, 0], [B, W0]]) { const im = g.createImageData(W0, H0); for (let yy = 0; yy < H0; yy++) im.data.set(q.subarray((H0 - 1 - yy) * W0 * 4, (H0 - yy) * W0 * 4), yy * W0 * 4); g.putImageData(im, ox, 0); } out.pics.push({ n: px.length, say, at: px.slice(0, 40), u: c.toDataURL('image/png') }); out.pics.sort((p, q) => q.n - p.n).splice(4); } }
        // ---- something that's moved since: a shape hidden behind a wall, put in front of the eye, is drawn; so's a row with one of it moved; and back
        const st = room.start, e = new T.Vector3(st.x, 1.6, st.z), look = () => { cam.updateMatrixWorld(); W.begin(cam); const f = W.f; W.end(); return (r) => r.f !== f || r.n !== 0; }; cam.fov = 78; cam.updateProjectionMatrix(); cam.position.copy(e); out.moved = []; const ahead = new T.Vector3();
        for (const row of [false, true]) for (let k = 0, done = false; k < 8 && !done; k++) { cam.rotation.set(0, k * Math.PI / 4, 0, 'YXZ'); let drawn = look(); const r = W.recs.find(r => !!r.im === row && !r.K && r.o.visible && !drawn(r) && r.o.parent === S && (!row || r.o.count > 1)); if (!r) continue; done = true; cam.getWorldDirection(ahead); const o = r.o, to = e.clone().addScaledVector(ahead, 0.6);
          if (!row) { const m = o.matrixWorld.clone(), c = new T.Vector3((r.box[0] + r.box[3]) / 2, (r.box[1] + r.box[4]) / 2, (r.box[2] + r.box[5]) / 2); o.matrixWorld.setPosition(new T.Vector3().setFromMatrixPosition(m).add(to).sub(c)); const there = look()(r); o.matrixWorld.copy(m); out.moved.push(['a shape', there, !look()(r)]); }
          else { const m = new T.Matrix4(), n = new T.Matrix4(); o.getMatrixAt(0, m); n.copy(m).setPosition(o.worldToLocal(to.clone())); o.setMatrixAt(0, n); o.instanceMatrix.needsUpdate = true; const there = look()(r); o.setMatrixAt(0, m); o.instanceMatrix.needsUpdate = true; out.moved.push(['a row', there, !look()(r)]); } }
        const back = W.holders[0].matrixWorld.clone(); W.holders[0].matrixWorld.elements[12] += 1; cam.updateMatrixWorld(); W.begin(cam); out.torn = !W.on; W.end(); W.holders[0].matrixWorld.copy(back); W.noWalls = false; W.place(W.holders[0].blk);
        // ---- a flat camera, and the sun's shadows: everything
        R.info.autoReset = false; const count = (c, on) => { W.off = !on; R.setRenderTarget(rt); R.info.reset(); R.render(S, c); R.setRenderTarget(null); W.off = false; return R.info.render.triangles; }; const flat = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 100); flat.position.set(st.x, 40, st.z); flat.lookAt(st.x, 0, st.z); flat.updateMatrixWorld(); count(flat, false); out.flat = [count(flat, true), count(flat, false)];      // (the first with a new camera has what the last one's food was put out for in it)
        if (R.shadowMap.enabled) { const sh = (on) => { R.shadowMap.autoUpdate = true; R.shadowMap.needsUpdate = true; const n = count(cam, on); R.shadowMap.autoUpdate = false; return n - count(cam, on); }; out.shadow = [sh(true), sh(false)]; }
        out.after = !W.cam && !W.on; out.specks = chk.specks; chk.close(); rt.dispose(); performance.now = now; return out;
      }, { SEED: +(process.env.SEED || 1), EYES: +(process.env.EYES || 30), OUT: !!process.env.WALLS_OUT, FIXED: SEEN[place] || [] });
      if (r.none) { C.ok(false, `${place}: no walls`); continue; } if (process.env.WALLS_OUT) { fs.mkdirSync(process.env.WALLS_OUT, { recursive: true }); r.pics.forEach((q, i) => { fs.writeFileSync(`${process.env.WALLS_OUT}/${place}-diff${i}.png`, Buffer.from(q.u.split(',')[1], 'base64')); console.log(`    ${place}-diff${i}.png: ${q.say}`); }); }
      const saved = 1 - r.on / r.off; console.log(`  ${place}: ${r.eyes} spots, ${r.compared} with something left out, ${r.bad} different (at worst ${r.worst} pixels; ${r.specks} specks of the software drawer's not counted, ${r.slips} looked at closer); ${(saved * 100).toFixed(0)}% of the triangles left out; ${r.used} of ${r.proven} walls that were tried`); for (const f of r.fails) console.log('   ', f);
      C.ok(r.bad === 0, `${place}: ${r.bad} of ${r.compared} views look different with things behind the walls left out: ${r.fails.slice(0, 3).join(' | ')}`); C.ok(saved > 0.25, `${place}: only ${(saved * 100).toFixed(0)}% of the triangles left out`);
      C.ok(r.used > r.proven * 0.8 && r.proven > 0, `${place}: only ${r.used} of the ${r.proven} walls that were tried are still there: try them again (tools/walls.mjs)`);
      for (const [what, there, back] of r.moved) { C.ok(there, `${place}: ${what} moved from behind a wall to in front of the eye isn't drawn`); C.ok(back, `${place}: ${what} put back behind its wall is drawn for good`); } C.ok(r.torn, `${place}: walls still hide things after a piece of the level has moved`); C.ok(r.moved.length > 0, `${place}: nothing behind a wall to move`);
      C.ok(r.flat[0] === r.flat[1], `${place}: a flat camera was given ${r.flat[0]} triangles of ${r.flat[1]}`); if (r.shadow) C.ok(r.shadow[0] === r.shadow[1] && r.shadow[1] > 0, `${place}: the sun's shadows were given ${r.shadow[0]} triangles of ${r.shadow[1]}`);
      C.ok(r.after, `${place}: still hiding after a draw`); C.ok(!p.errors.length, `${place}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    } finally { await b.close(); } }
  return C.fails;
}
