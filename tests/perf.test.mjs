// SMOOTH ON A PHONE / HEADSET: the speed-ups stay in, and still give exactly the same game.
//   - draw calls: each place's busiest view stays under its budget (phones and the Quest choke on draws long before
//     triangles); the food glow is one draw however much food there is; signs are packed onto shared sheets
//   - physics: no pair of bodies that can't be pushed is ever tested (animated characters against the furniture, the
//     floor, each other), and an animated character's joints aren't in the physics world at all
//   - keeping people out of the furniture (nearBlockers) gives exactly what checking every box did
//   - path finding (reused working arrays) finds exactly the same routes as a fresh search
//   - growing a size doesn't stop the game: every belly look is made beforehand
//   - characters out of view aren't drawn (every pixel in view the same)
//   - no shader is built in the middle of play (each was a stutter): they're all built while the level loads
//   - a sunny place: the tiny bits (bottle caps, cutlery, solar lights) aren't drawn into the sun's shadow map (no shadow you could see)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// draw calls from the start spot, all four ways (well under what it was: pub 862, Lidl 1701 before; 444 / 739 / 99 / 191 / 59 now)
export const BUDGET = { pub: 490, shop: 790, restaurant: 130, garden: 230, bedroom: 80 };
// the sun's shadow map in a sunny place: [shadow casters, shadow-map draws from the start spot] (169 casters before the tiny
// bits stopped casting, 138 / 139 now; the one tiny caster left is the table-tennis ball)
const CASTERS = { garden: [145, 150] };
const MODES = { pub: 'everyone', shop: 'sweep', restaurant: 'date', garden: 'bbq', bedroom: 'everyone' };

export default async function () {
  const C = checker('perf'), b = await launch();
  try {
    for (const place of (process.env.PLACES || Object.keys(BUDGET).join(',')).split(',')) {
      const p = await newPage(b, { width: 900, height: 560 });
      try {
        await startGame(p, { place, mode: MODES[place] });
        const r = await p.evaluate(async () => {
          RS.renderer.setAnimationLoop(null); RS.sim(2, 1 / 30);
          const out = {}, R = RS.renderer, T = RS.THREE, st = RS.room.start;
          // the busiest of the four views from the start spot
          const cam = new T.PerspectiveCamera(70, 900 / 560, 0.05, 40); let worst = 0;
          for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { cam.position.set(st.x, 1.6, st.z); cam.rotation.set(-0.1, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); R.info.reset(); R.render(RS.scene, cam); worst = Math.max(worst, R.info.render.calls); }
          out.calls = worst;
          // a sunny place: what's drawn into the sun's shadow map (none of the tiny bits: perf.js castsShadow)
          const P = await import('./js/perf.js'), ws = new T.Vector3(); out.casters = 0; out.tiny = [];
          if (RS.room.shadows) { RS.scene.traverse(o => { if (!o.isMesh || !o.castShadow || o.isSkinnedMesh || (o.parent && o.parent.isBone)) return; out.casters++;
              const g = o.geometry; if (o.isInstancedMesh || !g.boundingSphere) return; o.getWorldScale(ws); if (g.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z) < P.SHADOW_TINY) out.tiny.push(o.name || o.parent.name || '?'); });
            const cam2 = new T.PerspectiveCamera(70, 900 / 560, 0.05, 40); cam2.position.set(st.x, 1.6, st.z); cam2.updateMatrixWorld();
            R.info.autoReset = false; R.info.reset(); R.render(RS.scene, cam2); const all = R.info.render.calls; R.info.autoReset = true; R.render(RS.scene, cam2); out.shadowDraws = all - R.info.render.calls; }
          // the glow round food: one draw for all of it, no sprite per item
          out.haloSprites = 0; for (const it of RS.items.items) it.obj.traverse(o => { if (o.isSprite) out.haloSprites++; });
          out.haloLayers = RS.scene.children.filter(o => o.name === 'food halos').length;
          out.glowing = RS.items.items.filter(it => it.halo && !it.dead).length;
          out.signsLeft = RS.scene.children.filter(o => o.isMesh && o.userData.sign && !o.userData.live && o.userData.sign !== 'photo').length;
          out.signSheets = RS.scene.children.filter(o => o.name === 'signs').length;
          // physics: count pairs the broadphase lets through where neither body can move
          const W = RS.physics.world, CANNON = (await import('cannon-es')), DYN = CANNON.Body.DYNAMIC; let stillPairs = 0, pairs = 0;
          const p1 = [], p2 = []; W.broadphase.collisionPairs(W, p1, p2); pairs = p1.length; for (let i = 0; i < p1.length; i++) if (!(p1[i].type & DYN) && !(p2[i].type & DYN)) stillPairs++;
          out.pairs = pairs; out.stillPairs = stillPairs;
          // an animated character's joints are out of the world; a ragdoll's are in
          const c = RS.cast.find(x => x.rag && x.rag.joints && x.rag.joints.length && x.rag.mode !== 'ragdoll');
          if (c) { const inW = () => c.rag.joints.filter(j => W.constraints.includes(j.c)).length; out.jointsAnim = inW(); c.rag.setMode('ragdoll', 0); out.jointsRag = inW(); out.jointsAll = c.rag.joints.length; c.rag.setMode('anim'); out.jointsBack = inW(); }
          // keeping people out of furniture: the same answer as checking every box, at 3000 random spots
          const room = RS.room, B = room.bounds; let diff = 0;
          const ref = (root) => { for (const k of room.blockers) { const p = 0.22; if (root.x > k.x0 - p && root.x < k.x1 + p && root.z > k.z0 - p && root.z < k.z1 + p) { const dl = root.x - (k.x0 - p), dr = (k.x1 + p) - root.x, dn = root.z - (k.z0 - p), df = (k.z1 + p) - root.z; const mn = Math.min(dl, dr, dn, df); if (mn === dl) root.x = k.x0 - p; else if (mn === dr) root.x = k.x1 + p; else if (mn === dn) root.z = k.z0 - p; else root.z = k.z1 + p; } } };
          const cc = RS.cast.find(x => x.rag && x.rag.constrain); if (cc) { const seat = cc.seated; cc.seated = false; let s = 7;
            const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
            for (let i = 0; i < 3000; i++) { const x = B.x0 + 0.3 + rnd() * (B.x1 - B.x0 - 0.6), z = B.z0 + 0.3 + rnd() * (B.z1 - B.z0 - 0.6), a = { x, z }, q = { x, z }; cc.rag.constrainForget && cc.rag.constrainForget(); cc.rag.constrain(a); ref(q); if (a.x !== q.x || a.z !== q.z) diff++; }
            cc.seated = seat; }
          out.pushDiff = diff;
          // path finding: the same routes as a fresh search (the working arrays thrown away before each one)
          const nav = room.nav; out.navDiff = null;
          if (nav) { let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; out.navDiff = 0; const key = (r) => r ? r.map(v => v.x.toFixed(4) + ',' + v.y.toFixed(4)).join(';') : 'none';
            for (let i = 0; i < 40; i++) { const a = [B.x0 + rnd() * (B.x1 - B.x0), B.z0 + rnd() * (B.z1 - B.z0)], c2 = [B.x0 + rnd() * (B.x1 - B.x0), B.z0 + rnd() * (B.z1 - B.z0)];
              const warm = key(nav.path(a[0], a[1], c2[0], c2[1])); nav._g = null; const fresh = key(nav.path(a[0], a[1], c2[0], c2[1])); if (warm !== fresh) out.navDiff++; } }
          return out;
        });
        // characters are skipped when they're out of view (with twelve players, every phone drew all eleven others every
        // frame, behind it or not), and what's in view is exactly the same: every pixel, from 8 directions (shadows too)
        if (place === 'pub' || place === 'garden') { const cv = await p.evaluate(() => { const T = RS.THREE, R = RS.renderer, st = RS.room.start;
            const skins = []; for (const c of RS.cast) if (c.rag && c.rag.group) c.rag.group.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
            const rt = new T.WebGLRenderTarget(240, 150), a = new Uint8Array(240 * 150 * 4), bb = new Uint8Array(240 * 150 * 4), cam = new T.PerspectiveCamera(70, 1.6, 0.05, 60); let diff = 0, saved = 0;
            for (let k = 0; k < 8; k++) { cam.position.set(st.x, 1.6, st.z); cam.rotation.set(-0.1, k / 8 * Math.PI * 2, 0, 'YXZ'); cam.updateMatrixWorld();
              R.setRenderTarget(rt); R.info.reset(); R.render(RS.scene, cam); const c1 = R.info.render.calls; R.readRenderTargetPixels(rt, 0, 0, 240, 150, a);
              const was = skins.map(m => m.frustumCulled); skins.forEach(m => { m.frustumCulled = false; }); R.info.reset(); R.render(RS.scene, cam); saved += R.info.render.calls - c1; R.readRenderTargetPixels(rt, 0, 0, 240, 150, bb); skins.forEach((m, j) => { m.frustumCulled = was[j]; });
              for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - bb[j]) + Math.abs(a[j + 1] - bb[j + 1]) + Math.abs(a[j + 2] - bb[j + 2]) > 6) diff++; }
            R.setRenderTarget(null); rt.dispose(); return { skins: skins.length, culled: skins.filter(m => m.frustumCulled).length, diff, saved }; });
          C.ok(cv.skins > 0 && cv.culled === cv.skins, `${place}: ${cv.skins - cv.culled} of ${cv.skins} character bodies are drawn even when out of view`);
          C.ok(cv.diff === 0, `${place}: skipping characters out of view changed ${cv.diff} pixels (someone in view went missing)`);
          console.log(`  ${place}: characters out of view skipped: ${cv.saved} draws saved over 8 views, ${cv.diff} pixels different`); }
        // no first-time stutters: once the level's warmed up, playing (power-ups, eating, attacks) builds no new shaders
        await p.waitForFunction(() => RS.cast.every(c => !c.rag || c.rag.ready), null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(1500);      // (the people's models are in: their shaders are warmed once they've loaded)
        await p.waitForFunction(() => window.__shaderWarm, null, { timeout: 240000 });
        const sh = await p.evaluate(async () => { const R = RS.renderer, PU = Object.keys((await import('./js/powerups.js')).POWERUPS || {}); let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
          for (let i = 0; i < 3; i++) { RS.sim(0.2, 1 / 30); R.render(RS.scene, RS.player.camera); }      // (the very first frames: a sunny place's shadows)
          const n0 = R.info.programs.length, had = new Set(R.info.programs);
          for (let i = 0; i < 60; i++) { const k = rnd();
            if (k < 0.25 && RS.powerups && PU.length) RS.powerups.give(PU[Math.floor(rnd() * PU.length)]);
            else if (k < 0.45) { const it = RS.items.items.find(x => !x.dead && !x.heldBy); if (it && RS.player.flatGrab) { RS.player.flatGrab(it); RS.player.flatEat && RS.player.flatEat(); } }
            else if (k < 0.6) { const c = RS.cast.find(x => x.rag && x.rag.mesh && !x.down); if (c) try { RS.director.launch({ c, attack: { key: undefined } }); } catch (e) {} }
            RS.sim(0.25, 1 / 30); R.render(RS.scene, RS.player.camera); }
          const on = (q) => { const L = []; RS.scene.traverse(o => { for (const m of [].concat(o.material || [])) { const t = R.properties.get(m), P = t.programs ? [...t.programs.values()] : []; if (P.includes(q)) { let n = o.name, u = o; while (!n && (u = u.parent)) n = u.name; L.push(`${o.type} ${n || '?'}`); } } }); return [...new Set(L)].slice(0, 3); };
          return { built: R.info.programs.length - n0, what: R.info.programs.filter(q => !had.has(q)).map(q => `${q.name || q.type} on ${on(q).join(', ') || 'nothing in the scene now'}`), warm: window.__shaderWarm }; });
        C.ok(sh.built === 0, `${place}: ${sh.built} shaders built during play (each one a stutter on a phone or headset): warm-up didn't cover them: ${sh.what.join(' | ')}`);
        // a new game straight after another, again and again, while the shaders are being built: nothing may throw (three.js's
        // own background building threw from a timer, out of anyone's reach, when a material it was waiting on went)
        if (place === 'pub') { await p.evaluate(async () => { for (const m of ['roam', 'everyone', 'runpub', 'roam0', 'everyone']) { RS.newGame(m); RS.sim(0.1, 1 / 30); await new Promise(r => setTimeout(r, 120)); } });
          await p.waitForTimeout(4000); C.ok(!p.errors.length, 'new games while shaders were being built: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); }
        // the belly's looks: all made within a short while of starting (in quiet moments), so growing never waits
        await p.waitForFunction(() => { const c = RS.player.bellyModel.cache; let n = 0; for (let s = 0; s <= 5; s++) if (c[s] && c[s].skin && c[s].tee) n++; return n === 6; }, null, { timeout: 25000 }).catch(() => {});
        const belly = await p.evaluate(() => { const c = RS.player.bellyModel.cache; let n = 0; for (let s = 0; s <= 5; s++) if (c[s] && c[s].skin && c[s].tee) n++; return n; });
        console.log(`  ${place}: ${r.calls} draws (budget ${BUDGET[place]}), ${r.signSheets} sign sheets (${r.signsLeft} single signs left), ${r.pairs} physics pairs, ${r.glowing} glowing food in ${r.haloLayers} draw, belly looks ready ${belly}/6, ${sh.built} shaders built in play (${sh.warm.programs} warmed in ${sh.warm.ms}ms)`);
        C.ok(r.calls <= BUDGET[place], `${place}: ${r.calls} draw calls (budget ${BUDGET[place]})`);
        if (CASTERS[place]) { console.log(`  ${place}: ${r.casters} sun shadow casters (budget ${CASTERS[place][0]}), ${r.shadowDraws} shadow-map draws (budget ${CASTERS[place][1]}), tiny: ${r.tiny.join(', ') || 'none'}`);
          /* (no shadow map of its own now: the sun's shadows are drawn once a game, js/sunlight.js) */ C.ok(r.casters <= CASTERS[place][0] && (r.shadowDraws ?? 0) <= CASTERS[place][1], `${place}: ${r.casters} shadow casters, ${r.shadowDraws} shadow-map draws (budget ${CASTERS[place].join(', ')})`);
          C.ok(r.tiny.length <= 1, `${place}: tiny things cast sun shadows (an extra draw each for a shadow nobody sees): ${r.tiny.join(', ')}`); }
        C.ok(r.haloSprites === 0 && r.haloLayers === 1, `${place}: food glow isn't one layer (${r.haloSprites} sprites, ${r.haloLayers} layers)`);
        C.ok(r.signsLeft <= 2, `${place}: ${r.signsLeft} signs weren't packed onto sheets`);
        C.ok(r.stillPairs === 0, `${place}: ${r.stillPairs} physics pairs where nothing can move are still being tested`);
        if (r.jointsAll) C.ok(r.jointsAnim === 0 && r.jointsRag === r.jointsAll && r.jointsBack === 0, `${place}: joints in the world: animated ${r.jointsAnim}, ragdoll ${r.jointsRag}/${r.jointsAll}, back ${r.jointsBack}`);
        C.ok(r.pushDiff === 0, `${place}: keeping people out of the furniture gave a different answer at ${r.pushDiff} of 3000 spots`);
        if (r.navDiff !== null) C.ok(r.navDiff === 0, `${place}: ${r.navDiff} of 40 routes differ from a fresh search`);
        C.ok(belly === 6, `${place}: only ${belly} of 6 belly looks made after 9s (growing would stop the game to make one)`);
        C.ok(!p.errors.length, `${place}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      } catch (e) { C.ok(false, `${place}: ${e.message.slice(0, 300)}`); }
      await p.context().close();
    }
  } finally { await b.close(); }
  return C.fails;
}
