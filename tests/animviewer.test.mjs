// THE CHARACTER ANIMATION VIEWER (developer mode -> MODELS -> ANIMATION VIEWER, js/animviewer.js), on a phone held upright:
//   - it opens from the dev panel's MODELS page, with the character on show;
//   - it gets to any of the character's animations (Harry's SWIPE RIGHT here), plays, pauses (time stands still) and
//     scrubs (the time picked is the time shown);
//   - BONES draws the skeleton, POINTS each hand's own frame, WIRE the wireframe, NEUTRAL a second him standing still,
//     the camera goes close on a hand; nothing goes NaN;
//   - its bars stay out of the middle of the screen (CLAUDE.md: x 30-70%, y 30-70% clear), the game's HUD hidden under it;
//   - CLOSE puts everything back: no bodies, overlays, camera or frame hooks of its own left.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('animviewer'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    await p.evaluate(() => RS.renderer.setAnimationLoop(null));
    await p.waitForFunction(() => document.querySelector('[data-tab="models"]'), null, { timeout: 30000 });
    const n0 = await p.evaluate(() => RS.onFrame.length);
    await p.evaluate(() => document.querySelector('[data-tab="models"]').click());
    await p.evaluate(() => document.querySelector('[data-viewer]').click());
    await p.waitForFunction(() => window.__animViewer, null, { timeout: 30000 });
    const r = await p.evaluate(async () => {
      const V = window.__animViewer.V, bad = [], step = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30, 1 / 30); };
      const click = (k) => document.querySelector(`#av-root [data-k="${k}"]`).click();
      while (V.ch !== 'harry') click('ch+');
      for (let i = 0; i < 600 && !(V.av && V.av.c.rag && V.av.c.rag.mesh && V.av.c.rag.digits); i++) { step(1); await new Promise(res => setTimeout(res, 20)); }
      for (let i = 0; i < 80 && V.anim !== 'swipe'; i++) click('an+');
      if (V.anim !== 'swipe') bad.push('no SWIPE RIGHT for Harry');
      step(40);
      if (!(V.av.emote && V.av.emote.id === 'swipe')) bad.push('the emote is not playing');
      // pause: time stands still
      click('play'); const t0 = V.t; step(15); if (Math.abs(V.t - t0) > 0.01) bad.push(`paused, but time went on ${(V.t - t0).toFixed(3)}s`);
      // scrub to half way
      const s = document.getElementById('av-scrub'); s.value = '500'; s.dispatchEvent(new Event('input')); step(2);
      const want = 0.5 * (4.4 + 0.6); if (Math.abs(V.t - want) > 0.05) bad.push(`scrubbed to ${want}s, shows ${V.t.toFixed(2)}s`);
      // every view
      for (const k of ['bones', 'wire', 'points', 'neutral', 'view']) click(k);
      step(4);
      const r = V.av.c.rag, cnt = (o) => o.geometry.drawRange.count;
      let lines = 0, axes = 0; RS.scene.traverse(o => { if (o.isLineSegments && o.type !== 'AxesHelper' && o.visible && o.material && o.material.depthTest === false && o.geometry.drawRange.count < 1e6) lines = Math.max(lines, cnt(o) / 2); if (o.type === 'AxesHelper' && o.visible) axes++; });
      if (lines < 10) bad.push(`BONES: ${lines} bones drawn`);
      if (axes < 2) bad.push(`POINTS: ${axes} frames drawn`);
      if (!r.mesh.material.wireframe) bad.push('WIRE: no wireframe');
      if (!V.twin) bad.push('NEUTRAL: no second body');
      if (V.view !== 'R') bad.push('the camera is not on the right hand');
      if (!r.bones.every(bn => [bn.position.x, bn.position.y, bn.position.z, bn.quaternion.w].every(Number.isFinite))) bad.push('a bone went NaN');
      click('play'); step(30);
      // the bars: out of the middle of the screen
      const H = innerHeight, top = document.querySelector('.av-top').getBoundingClientRect(), bot = document.querySelector('.av-bot').getBoundingClientRect();
      if (top.bottom > 0.3 * H || bot.top < 0.7 * H) bad.push(`the bars reach into the middle (top to ${Math.round(top.bottom)}, bottom from ${Math.round(bot.top)} of ${H})`);
      // (nothing of the game's HUD over it: its bars are all there is)
      const dv = document.getElementById('dev-btn'); if (dv && getComputedStyle(dv).visibility !== 'hidden') bad.push('the game HUD shows through');
      { const c = window.__devCam(); RS.renderer.render(RS.scene, c); }
      return { bad };
    });
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/animviewer.png' }).catch(() => {});
    const done = await p.evaluate(() => { const bad = []; document.querySelector('#av-root [data-k="close"]').click(); RS.sim(1 / 30, 1 / 30);
      if (document.getElementById('av-root')) bad.push('the viewer is still on screen');
      if (window.__animViewer) bad.push('the viewer is still there');
      let left = 0; RS.scene.traverse(o => { if (o.type === 'AxesHelper') left++; }); if (left) bad.push(left + ' overlays left in the scene');
      if (window.__devCam && window.__devCam()) bad.push('its camera is still in use');
      return { bad, n: RS.onFrame.length }; });
    for (const x of r.bad.concat(done.bad)) C.ok(false, x);
    C.ok(done.n === n0, `frame hooks: ${n0} before, ${done.n} after`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  viewer: ${r.bad.length + done.bad.length ? 'BAD ' + r.bad.concat(done.bad).join('; ') : 'ok'}`);
  } finally { await b.close(); }
  return C.fails;
}
