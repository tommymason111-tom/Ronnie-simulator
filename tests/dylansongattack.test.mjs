// DYLAN'S OASIS ATTACK with his own recording (js/dylansong.js), a phone 390x844: the song plays once, you're frozen for its
// whole 13.1s, his four lyric bubbles come up in order, and the cutscene ends cleanly with Dylan done afterwards. (The card's
// text fitting: attackcards.test.mjs.) SHOT=<png>: a frame with a lyric bubble up.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('dylansongattack'), b = await launch();
  try {
    const p = await newPage(b);      // (the desktop cast has Dylan in it; the phone's smaller one may not: the shot below is resized to 390x844)
    await startGame(p, { place: 'pub', mode: 'everyone' }); await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); window.__ft = []; const of = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (tx, ...a) { if (window.__ft[window.__ft.length - 1] !== tx) window.__ft.push(tx); return of.call(this, tx, ...a); }; const D = RS.director, V = await import('./js/voices.js'), P = RS.player;
      D.nextAttackT = 999; const dy = D.cast.find(c => c.id === 'dylan'); if (!dy) return null;
      for (let i = 0; i < 30 && dy.state === 'act'; i++) RS.sim(1 / 30);
      const n0 = V.PLAYED.length, out = { ok: D.launch({ c: dy, attack: { key: 'oasis' } }), bubbles: [], frozenMax: 0 }; let cutT0 = -1, t = 0;
      for (let i = 0; i < 30 * 30; i++) { RS.sim(1 / 30); D.nextAttackT = 999; t += 1 / 30; const fx = D.g.fx;
        if (fx.cut && fx.cut.kind === 'oasis' && cutT0 < 0) cutT0 = t; out.frozenMax = Math.max(out.frozenMax, P.fx.frozen || 0);
        const bt = (dy.bubbleText || '').trim(); if (bt && out.bubbles[out.bubbles.length - 1] !== bt) out.bubbles.push(bt);
        if (!window.__shotAt && window.__ft.some(x => /don't look back/.test(x)) && fx.cut) { window.__shotAt = t; break; } }
      const A = await import('./js/audio.js'); out.ctxOn = !!(A.audioCtx && A.audioCtx() && A.audioCtx().state === 'running'); out.songs = V.PLAYED.slice(n0).filter(x => x.song).length; out.shotAt = window.__shotAt || null;  out.cutT0 = cutT0; return out; });
    console.log('  ' + JSON.stringify(r));
    C.ok(r && r.ok, 'no Dylan in the pub, or the attack didn\'t launch');
    if (r) {
      C.ok(!r.ctxOn || r.songs === 1, `the song played ${r.songs} times, not once`);
      C.ok(r.frozenMax > 12.8 && r.frozenMax < 13.3, `you were frozen for ${r.frozenMax}s, not the song's 13.1s`);
    }
    if (process.env.SHOT) { await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { window.dispatchEvent(new Event('resize')); RS.sim(1 / 30); }); await p.screenshot({ path: process.env.SHOT, timeout: 180000 }); }
    // the rest of it: the cutscene ends, "Sooo" comes up, and Dylan's done
    const e = await p.evaluate(() => { const D = RS.director, dy = D.cast.find(c => c.id === 'dylan'), seen = []; let done = false;
      for (let i = 0; i < 30 * 30; i++) { RS.sim(1 / 30); D.nextAttackT = 999; const bt = (dy.bubbleText || '').trim(); if (/Sooo/.test(bt)) seen.push(1); if (dy.state !== 'act' && !D.g.fx.cut) { done = true; break; } }
      return { done, sooo: seen.length > 0, lines: [...new Set(window.__ft.filter(x => /^(Her soul slides away|But don't look back in anger|I heard you say|Sooooooooo)$/.test(x)))], cut: !!D.g.fx.cut }; });
    console.log('  ' + JSON.stringify(e));
    C.ok(e.done && !e.cut, `the attack didn't end cleanly: ${JSON.stringify(e)}`);
    C.ok(JSON.stringify(e.lines) === JSON.stringify(['Her soul slides away', 'But don\'t look back in anger', 'I heard you say', 'Sooooooooo']), `the gig scene's lines aren't the song's four, in order: ${JSON.stringify(e.lines)}`);
    C.ok(!/Wonderwall|put down the pie/i.test(JSON.stringify(e)), 'the old Wonderwall words are still on the gig scene');
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
