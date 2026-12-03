// Bigger means FATTER, not taller (config.js heightOf / widthOf): at the top stage (10) you're only a little taller, so
// you never go up through a door frame, and much wider instead.
//   - an upright phone in the pub: your eyes at stage 10 stay under the cap (+10%) and your head under the lowest door
//     frame (the doors' lintels, found from the level itself); the belly in front of you is much wider than at stage 1
//   - every door in the pub (the garden's back door too): a stage-10 player walks through it from each side, wherever a
//     stage-1 player can (the collision grows a little but squeezes through, never stuck)
//   - the Quest: the headset's view at stage 10 is no higher than the cap either
//   - dev MODELS' ALL SIZES line-up: 1 to 10 grow much wider, barely taller
// SHOTS=dir saves screenshots there.
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import fs from 'fs'; import path from 'path';
const SHOTS = process.env.SHOTS || null, CAP = 1.1; let LOWEST = 2;
const shot = async (p, name, cam) => { if (!SHOTS) return; await p.evaluate((dev) => RS.renderer.render(RS.scene, (dev && window.__devCam && window.__devCam()) || RS.player.camera), !!cam); fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name), timeout: 180000 }).catch(() => {}); };
const grow = (p, st) => p.evaluate((st) => { const { G } = RS; if (st > G.stage) RS.addChonk(9999); RS.sim(3, 1 / 30); return { stage: G.stage, s: RS.player.scale }; }, st);
// (in the page) how high your eyes are off the floor
const EYE = () => { const P = RS.player, v = new RS.THREE.Vector3(); P.rig.updateMatrixWorld(true); P.camera.getWorldPosition(v); return v.y - ((RS.floorAt && RS.floorAt(v.x, v.z)) || 0); };

export default async function () {
  const C = checker('sizes'), b = await launch();
  try {
    for (const place of (process.env.PLACES || 'pub,restaurant,shop,garden').split(',')) { const T = place + ': ';      // (each place's doors: the pub's first, the rest were found stuck-prone nowhere but never tested)
      const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place, mode: 'roam', dev: true });
      await p.evaluate(() => RS.renderer.setAnimationLoop(null));
      // the doors: a frame over head height (looked for straight up from the floor: the level's boxes are merged), with floor
      // you can stand on either side of it and open space over that floor
      const doors = await p.evaluate(() => {
        const T = RS.THREE, room = RS.room, B = room.bounds, out = [], rc = new T.Raycaster(), up = new T.Vector3(0, 1, 0), o = new T.Vector3();
        const meshes = []; RS.scene.traverse(m => { const g = m.geometry; if (m.isMesh && m.visible && !m.isSkinnedMesh && g.attributes.position && g.attributes.position.array && (!g.index || g.index.array)) meshes.push(m); });      // (some drawn-only meshes let go of their arrays)
        const fl = (x, z) => (room.floorAt && room.floorAt(x, z)) || 0;
        const free = (x, z) => !(room.blockers || []).some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3 && (b.y1 ?? 1) > fl(x, z) + 0.3);
        const over = (x, z) => { const f = fl(x, z); rc.set(o.set(x, f + 1.85, z), up); rc.far = 1.2; const h = rc.intersectObjects(meshes, false)[0]; return h ? h.point.y - f : 9; };
        for (let x = B.x0 + 0.5; x < B.x1 - 0.5; x += 0.25) for (let z = B.z0 + 0.5; z < B.z1 - 0.5; z += 0.25) {
          if (!free(x, z)) continue; const low = over(x, z); if (low > 2.6) continue;
          for (const n of [[1, 0], [0, 1]]) { const a = [x - n[0] * 1.1, z - n[1] * 1.1], b = [x + n[0] * 1.1, z + n[1] * 1.1];
            if (!free(...a) || !free(...b) || over(...a) <= 2.6 || over(...b) <= 2.6) continue;
            if (out.some(d => Math.hypot(d.c[0] - x, d.c[1] - z) < 1)) continue;
            out.push({ c: [x, z], a, z: b, low }); } }
        if (!out.length) {      // (a place whose walls are drawn-only (no vertex arrays left to ray-cast; the restaurant is open plan): doorways are narrow gaps between two blockers a metre high)
          const wall = (x, z) => (room.blockers || []).some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && (b.y1 ?? 1) >= 0.85);
          for (let x = B.x0 + 0.5; x < B.x1 - 0.5; x += 0.2) for (let z = B.z0 + 0.5; z < B.z1 - 0.5; z += 0.2) {
            if (!free(x, z) || wall(x, z)) continue;
            for (const n of [[1, 0], [0, 1]]) { const m = [n[1], n[0]];      // (n: along the gap's walls; m: across them, through the doorway)
              let l = 0, r = 0; for (let d = 0.1; d <= 1.2; d += 0.1) { if (wall(x - m[0] * d, z - m[1] * d)) l = d; if (wall(x + m[0] * d, z + m[1] * d)) r = d; }
              const a = [x - n[0] * 1.2, z - n[1] * 1.2], b = [x + n[0] * 1.2, z + n[1] * 1.2];
              if (!l || !r || l + r < 0.6 || l + r > 2.4 || !free(...a) || !free(...b) || wall(...a) || wall(...b)) continue;
              if (out.some(d => Math.hypot(d.c[0] - x, d.c[1] - z) < 1)) continue;
              out.push({ c: [x, z], a, z: b, low: 9 }); } } }
        return out; });
      console.log('  doors: ' + doors.map(d => `(${d.c.map(v => v.toFixed(1))}) h${d.low.toFixed(2)}`).join(' '));
      const lowest = Math.min(...doors.map(d => d.low));      // (a doorway with no lintel counts as open)
      console.log(`  ${doors.length} doors in ${place}, the lowest frame ${lowest.toFixed(2)}m`);
      C.ok(doors.length >= (place === 'pub' ? 4 : 1) && (place !== 'pub' || lowest > 1.9), T + `doors not found: ${doors.length}, lowest ${lowest}`);
      // walk from one side to the other (the left stick, straight at it); true if you get there
      const through = (d, from, to) => p.evaluate(([from, to]) => { const P = RS.player; P.rig.updateMatrixWorld(true); const v = new RS.THREE.Vector3(); P.camera.getWorldPosition(v);
        P.rig.position.x += from[0] - v.x; P.rig.position.z += from[1] - v.z; P.airY = 0; RS.sim(0.2, 1 / 30);
        for (let i = 0; i < 120; i++) { P.camera.getWorldPosition(v); const dx = to[0] - v.x, dz = to[1] - v.z; if (Math.hypot(dx, dz) < 0.25) return true;
          P.flatYaw = Math.atan2(-dx, -dz) - P.rig.rotation.y; P.flatMove = { x: 0, z: -1 }; RS.sim(1 / 30, 1 / 30); }
        P.flatMove = { x: 0, z: 0 }; return false; }, [from, to]);
      const can1 = []; for (const d of doors) can1.push([await through(d, d.a, d.z), await through(d, d.z, d.a)]);
      const eye1 = await p.evaluate(EYE), belly1 = await p.evaluate(() => { RS.player.updateBelly(1 / 30, 0); return RS.player.bellyBall.getWorldScale(new RS.THREE.Vector3()).x; });
      const g = await grow(p, 9); C.ok(g.stage === 9 && g.s > 1.7, T + 'never got to stage 10: ' + JSON.stringify(g));
      const eye10 = await p.evaluate(EYE), belly10 = await p.evaluate(() => RS.player.bellyBall.getWorldScale(new RS.THREE.Vector3()).x);
      console.log(`  eyes ${eye1.toFixed(2)}m -> ${eye10.toFixed(2)}m at stage 10; belly ${belly1.toFixed(2)} -> ${belly10.toFixed(2)} wide`);
      C.ok(eye10 <= eye1 * CAP + 0.01, T + `stage 10's eyes too high: ${eye10.toFixed(2)}m (stage 1 ${eye1.toFixed(2)}m, cap x${CAP})`);
      // (the head-under-the-frame check is the pub's only: Lidl's lowest 'frame' (1.86m) is the tills' overhead signs, the restaurant's gaps have no lintels)
      C.ok(place !== 'pub' || eye10 + 0.15 < lowest, T + `stage 10's head (${(eye10 + 0.15).toFixed(2)}m) goes up through the lowest door frame (${lowest.toFixed(2)}m)`);
      C.ok(belly10 > belly1 * 2.5, T + `the belly barely grew: ${belly1.toFixed(2)} -> ${belly10.toFixed(2)}`);
      const stuck = []; for (let i = 0; i < doors.length; i++) { const d = doors[i], k = [await through(d, d.a, d.z), await through(d, d.z, d.a)]; k.forEach((ok, j) => { if (can1[i][j] && !ok) stuck.push(`(${d.c.map(v => v.toFixed(1))}) ${j ? 'back' : 'in'}`); }); }
      console.log(`  stage 1 walks through ${can1.flat().filter(Boolean).length} of ${can1.length * 2} door crossings; stage 10 stuck at ${stuck.length}`);
      C.ok(!stuck.length, T + 'stage 10 gets stuck in doors stage 1 walks through: ' + stuck.join(' | '));
      C.ok(can1.flat().filter(Boolean).length >= doors.length, T + `stage 1 can't walk through the doors either: ${JSON.stringify(can1)}`);
      // by the garden's back door, looking through it
      if (SHOTS && place === 'pub') { await p.evaluate(() => { const pn = document.getElementById('dev-panel'); if (pn && pn.classList.contains('on')) document.getElementById('dev-btn').click(); }); const d = doors.reduce((m, d) => d.c[1] > m.c[1] ? d : m); await p.evaluate(([d]) => { const P = RS.player, v = new RS.THREE.Vector3(); P.camera.getWorldPosition(v); P.rig.position.x += d.a[0] - v.x; P.rig.position.z += d.a[1] - v.z; P.flatYaw = Math.atan2(-(d.z[0] - d.a[0]), -(d.z[1] - d.a[1])) - P.rig.rotation.y; P.flatPitch = 0.05; RS.sim(0.5, 1 / 30); }, [d]); await shot(p, 'stage10-door.png'); }
      C.ok(!p.errors.length, T + 'phone page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      if (place === 'pub') LOWEST = lowest; await p.context().close(); }

    // ---- dev MODELS on the test grid: ALL SIZES, Ronnie 1 to 10
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      await p.evaluate(() => RS.renderer.setAnimationLoop(null));
      // dev MODELS: ALL SIZES, Ronnie 1 to 10
      await p.evaluate(() => { const pn = document.getElementById('dev-panel'); if (!pn.classList.contains('on')) document.getElementById('dev-btn').click(); pn.querySelector('[data-tab="models"]').click(); pn.querySelector('[data-mview="sizes"]').click(); });
      const row = await p.evaluate(async () => { for (let i = 0; i < 200; i++) { if (window.__devModels.M.figs.every(f => f.av.c.rag.mesh)) break; await new Promise(r => setTimeout(r, 50)); } RS.sim(0.5, 1 / 30);
        return window.__devModels.M.figs.map(f => { const b = new RS.THREE.Box3(), t = new RS.THREE.Box3(); f.av.c.rag.group.updateMatrixWorld(true); f.av.c.rag.group.traverseVisible(o => { if ((o.isMesh || o.isSkinnedMesh) && !o.isSprite) { t.makeEmpty(); t.expandByObject(o, true); b.union(t); } }); const s = b.getSize(new RS.THREE.Vector3()); return { w: Math.max(s.x, s.z), h: s.y }; }); });
      console.log(`  line-up: ${row.map(r => `${r.w.toFixed(2)}x${r.h.toFixed(2)}`).join(' ')}`);
      C.ok(row.length === 10 && row[9].h < row[0].h * CAP && row[9].h < LOWEST, `size 10 too tall: ${row[9] && row[9].h.toFixed(2)} (size 1 ${row[0] && row[0].h.toFixed(2)})`);
      C.ok(row.length === 10 && row[9].w > row[0].w * 2, `size 10 not wide enough: ${row[9] && row[9].w.toFixed(2)} (size 1 ${row[0] && row[0].w.toFixed(2)})`);
      if (SHOTS) { await p.evaluate(() => { document.querySelector('#dev-panel [data-mcam="1"]').click(); RS.sim(0.3, 1 / 30); document.getElementById('dev-btn').click(); }); await sleep(500); await shot(p, 'lineup-sizes.png', true); }
      C.ok(!p.errors.length, 'grid page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close(); }

    // ---- the Quest: your view at stage 10
    { const p = await newPage(b, { width: 700, height: 500, xr: true });
      await p.addInitScript(() => { try { sessionStorage.setItem('rs_dev', '1'); } catch (e) {} });
      await p.goto('http://game.local/index.html?go=1&place=pub&mode=roam');
      await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
      await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
      await p.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
      await p.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 60000 }); await sleep(1500);
      const vh = () => p.evaluate(() => { const P = RS.player; P.rig.updateMatrixWorld(true); return P.rig.scale.y * P.camera.position.y; });      // (the headset's height, as the game scales it)
      const h1 = await vh(); await grow(p, 9); const h10 = await vh();
      console.log(`  Quest: view ${h1.toFixed(2)}m -> ${h10.toFixed(2)}m at stage 10`);
      C.ok(h10 <= h1 * CAP + 0.01, `the headset's view grows too tall: ${h1.toFixed(2)} -> ${h10.toFixed(2)}`);
      C.ok(!p.errors.length, 'Quest page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      await p.context().close(); }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e.message).slice(0, 600)); }
  await b.close(); return C.fails;
}
