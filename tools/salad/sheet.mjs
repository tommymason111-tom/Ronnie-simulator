// What a ROCKET LEAGUE ground looks like in the real game: the driver's seat at kick-off, from above, a goal (an upright phone), and one wide.
//   node tools/salad/sheet.mjs <folder> [salad,oyster,waterside] [sky] [kick,above,goal,wide]      -> <folder>/<ground>_<shot>.png
import fs from 'fs'; import { launch, newPage, startGame } from '../../tests/lib/game.mjs';
const [out, ids = 'salad,oyster,waterside', sky = 'sunny', only = 'kick,above,goal,wide'] = process.argv.slice(2), want = only.split(',');
fs.mkdirSync(out, { recursive: true }); const b = await launch();
const AT = { above: [[0, 104, 92], [0, 0, 6], 62], goal: [[6, 7, -8], [0, 5.5, -52], 58], wide: [[33, 15, 43], [-7, 1, -14], 58] };
try {
  for (const [w, h, mobile, shots] of [[390, 844, true, ['kick', 'above', 'goal']], [1280, 720, false, ['wide']]]) {
    const do_ = shots.filter(s => want.includes(s)); if (!do_.length) continue;
    const p = await newPage(b, { width: w, height: h, mobile, dsf: 2 }); await startGame(p, { place: 'bowl', mode: 'salad' });
    await p.waitForFunction(() => RS.director.fives && RS.director.fives.state === 'garage', null, { timeout: 60000, polling: 50 });
    for (const id of ids.split(',')) {
      await p.evaluate(({ id, sky }) => { RS.renderer.setAnimationLoop(window.__loop || null); const f = RS.director.fives; if (f.state === 'match') { f.endMatch(); f.go('garage'); } f.begin({ id: 7, seed: 11, sides: f.sides, opts: { mins: 5, level: 1, mode: 'match', rules: {}, arena: id }, names: null, sky }); }, { id, sky });
      const t0 = Date.now(); while (await p.evaluate(() => RS.director.fives.state !== 'match')) { if (Date.now() - t0 > 60000) throw new Error('no match in ' + id); await p.evaluate(() => { try { RS.director.fives.update(1 / 30); } catch (e) { } }); await p.waitForTimeout(60); }
      const got = await p.evaluate(async () => { window.__B = (await import('./js/levels/bowl.js')).bowl; const f = RS.director.fives, m = f.match; for (let i = 0; i < 75 && m.phase !== 'play'; i++) f.update(1 / 30); return [__B.arena, __B.skyName, m.phase]; });
      for (const s of do_) {
        await p.evaluate((at) => {
          const R = RS.renderer, f = RS.director.fives, C = f.viewCam(); if (at) document.body.classList.add('sheet');
          if (!document.querySelector('#sheetcss')) document.head.appendChild(Object.assign(document.createElement('style'), { id: 'sheetcss', textContent: 'body.sheet *:not(canvas){visibility:hidden!important} body.sheet canvas{visibility:visible!important}' }));
          if (at) { C.position.set(...at[0]); C.fov = at[2]; C.updateProjectionMatrix(); C.lookAt(...at[1]); C.updateMatrixWorld(); __B.eye(C.position); f.view.cast(C); } R.render(RS.scene, C);
        }, AT[s] || null);
        await p.screenshot({ path: `${out}/${id}_${s}.png` }); 
      }
      await p.evaluate(() => document.body.classList.remove('sheet')); console.log(id, w, got.join(' '));
    }
    if (p.errors.length) console.log('page errors', p.errors.slice(0, 2).join(' | ').slice(0, 300)); await p.close();
  }
} finally { await b.close(); }
