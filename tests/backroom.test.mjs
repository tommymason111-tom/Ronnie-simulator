// THE BACK ROOM (js/backroom.js: heavy sums done off the game's own thread), 390x844 with touch:
//   - it starts, and what it works out is what the game works out itself, to the last bit: every food's close-up shape,
//     its far shapes, a bite out of it, the belly's looks, and hands fitted round things
//   - with it, the game never makes a food's shape itself once it's playing, and a bite shows
//   - without it (rs_backroom=0, an old browser), everything's still made, a slice at a time; and when its file never comes
// BROWSER=webkit runs it in Safari's engine.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('backroom'), b = await launch();
  try {
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      const r = await p.evaluate(async () => {
        const B = await import('./js/backroom.js'), until = async (f, ms) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise(r => setTimeout(r, 50)); return f(); };
        const out = { up: await until(() => B.up(), 60000), bad: [], n: 0, fits: 0, sup: typeof Worker !== 'undefined' }; if (!out.up) return out;
        RS.renderer.setAnimationLoop(null);
        const F = await import('./js/foods.js'), K = await import('./js/foodcut.js'), G = await import('./js/geo.js'), M = await import('./js/foodmodels.js'), V = await import('./js/foodveg.js'), H = await import('./js/grips.js'), Br = await import('./js/brands.js'), Be = await import('./js/belly.js'), P = await import('./js/bodyprep.js'), T = RS.THREE;
        const print = (at) => Object.keys(at).sort().map(k => k + at[k].itemSize + ':' + P.bytesPrint(at[k].array.slice().buffer)).join(), all = { ...M.HI, ...V.HI2 }, never = () => false, run = (it) => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
        const px = Br.brandPrint('cadbury', 230, 140, Br.cadburyWrapper).d, same = (what, back, here) => { out.n++; if (print(back.shape.attrs) !== print(here.attributes)) out.bad.push(what); };
        for (const type of Object.keys(all)) { const d = { key: 't_' + type, type, recipe: type, print: type === 'choc' ? ['cadbury', 230, 140, px] : null }, here = G.sealSolid(K.solidOnly(all[type](), type));
          same(type, await B.ask('hi', d), here);
          if (['burger', 'choc', 'crisps', 'banana', 'doughnut'].includes(type)) { same(type + ' far', await B.ask('far', { ...d, budget: 1000, last: true }), G.sealSolid(run(K.farSteps(here, never, 1000)), true)); K.farPre.delete(here); same(type + ' bitten', await B.ask('cut', { ...d, frac: 0.4 }), run(K.biteCutSteps(here, type, 0.4, never))); }
          await new Promise(r => setTimeout(r, 0)); }
        same('given', await B.ask('cut', { key: 'mine', type: 'burger', frac: 0.3 }, { give: () => F.packShape(F.itemParts('burger')[0][0]) }), run(K.biteCutSteps(F.itemParts('burger')[0][0], 'burger', 0.3, never)));
        for (const [st, shirt] of [[0, false], [3, true], [5, true]]) same('belly ' + st + shirt, await B.ask('belly', { st, shirt }), Be.bellyLook(st, shirt));
        for (const ch of ['tommy', 'chloe']) { const pup = RS.net.makeAvatar({ id: 'br_' + ch, name: '', char: ch }); pup.noTag = true; await until(() => pup.c.rag && pup.c.rag.mesh, 60000);
          for (const type of ['pint', 'burger', 'phone']) { let obj = null; if (type === 'phone') obj = (await import('./js/squad.js')).makeProp('phone', 1); else obj = new F.Item(type).obj; const D = pup.c.rag.digits.lArmR, spec = H.gripOf(type); obj.scale.setScalar(1);
            const back = await H.fitAway(D, 'br_' + type, obj, spec, 1), here = H.fitGrip(D, H.surfaceOf('br_' + type, obj, spec.abs ? new T.Vector3(...spec.abs) : null), spec, 1); out.fits++;
            if (!back || P.bytesPrint(back.q.slice().buffer) !== P.bytesPrint(here.q.slice().buffer) || back.T.elements.join() !== here.T.elements.join()) out.bad.push(ch + "'s " + type); }
          try { pup.dispose(); } catch (e) {} }
        out.stats = { ...B.backStats }; return out; });
      C.ok(r.up, 'the back room never opened'); C.ok(!r.bad.length, `not what the game works out itself: ${r.bad.join(', ')}`); C.ok(!r.up || (r.n >= 50 && r.fits === 6), `only ${r.n} shapes and ${r.fits} holds looked at`);
      C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | ')); console.log(`  the back room: ${r.n} shapes and ${r.fits} holds the same; ${JSON.stringify(r.stats)}`); await p.context().close(); }
    for (const off of [false, true]) { const p = await newPage(b, { width: 390, height: 844, mobile: true }); if (off) await p.addInitScript(() => sessionStorage.setItem('rs_backroom', '0'));
      await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      const r = await p.evaluate(async (off) => {
        const F = await import('./js/foods.js'), B = await import('./js/backroom.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), t0 = performance.now(); if (!off) while (!B.up() && performance.now() - t0 < 60000) await wait(50);
        const made0 = F.biteStats.here || 0, more = () => F.warmFood(); let n = 0; while (more() && performance.now() - t0 < 150000 && n++ < 1e5) await wait(off ? 0 : 5);
        const it = RS.items.spawn('burger', new RS.THREE.Vector3(0, 1, -2)); it.setBites(it.bitesLeft - 1); const t1 = performance.now(); const shown = () => it.shapes.every(([m, base]) => m.geometry !== base); while (!shown() && performance.now() - t1 < 60000) await wait(50);
        return { made: (F.biteStats.here || 0) - made0, shown: shown(), up: B.up(), jobs: B.backStats.jobs, cache: F.biteCacheBytes().stages }; }, off);
      const how = off ? 'without it' : 'with it'; C.ok(r.shown, `${how}: a bite never showed`); C.ok(r.cache > 5, `${how}: only ${r.cache} bites made ahead`);
      C.ok(off ? !r.up && r.made > 10 : r.up && r.made === 0, `${how}: ${r.made} foods' shapes made on the game's own thread, ${r.jobs} jobs in the back room`);
      C.ok(!p.errors.length, `${how}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | ')); console.log(`  ${how}: ${JSON.stringify(r)}`); await p.context().close(); }
    // its own file never comes: given up on, and what was asked of it is made on the page
    { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.route(/js\/backwork\.js/, () => {}); await startGame(p, { place: 'grid', mode: 'roam', dev: true });
      const r = await p.evaluate(async () => { const B = await import('./js/backroom.js'), A = await import('./js/gunsahead.js'), K = await import('./js/sndkit.js'), t0 = performance.now(), wait = (ms) => new Promise(r => setTimeout(r, ms)); B.open(); const gun = A.gunReady('monstor').then(() => K.gunHere('monstor')); const got = await Promise.race([gun, wait(90000).then(() => 'never')]); return { usable: B.usable(), got, s: Math.round((performance.now() - t0) / 1000) }; });
      C.ok(!r.usable && r.got === true, `its file never came: ${JSON.stringify(r)}`); console.log(`  its file never came: a gun made on the page after ${r.s}s`); await p.context().close(); }
  } catch (e) { C.ok(false, e.message.slice(0, 400)); }
  await b.close(); return C.fails;
}
