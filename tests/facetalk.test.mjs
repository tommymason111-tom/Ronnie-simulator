// FACES IN THE GAME (rig.js face expressions). In the pub: someone with a line to say talks with their mouth (the jaw
// moving while the bubble's up) and their face takes the line's mood (a hit: angry; a greeting: a smile); it all
// settles back once they've said it. Being knocked down: a moment's surprise. And the faces stay inside a natural
// range: no part of the face moves more than a few mm.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('facetalk'), b = await launch();
  try {
    const p = await newPage(b, { width: 640, height: 400 });
    await startGame(p, { place: 'pub', mode: 'everyone' });
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); sessionStorage.setItem('rs_rigall', '1'); const D = RS.director; D.nextAttackT = 1e9;      // (every body's skin worked out, seen or not)
      const draw = () => RS.renderer.render(RS.scene, RS.player.camera);      // (the face is worked out as the skin is drawn)
      const run = (secs) => { for (let i = 0; i < secs * 30; i++) { RS.sim(1 / 30, 1 / 30); draw(); } };      // (drawn every step, as in the game: the face moves as it's drawn)
      const out = {}; const cast = RS.cast.filter(c => c.rag && c.rag.mesh && c.rag.rig && c.rag.rig.skin && c.rag.rig.skin.face && c.rag.rig.skin.face.ex);
      out.withFaces = cast.length;
      const c = cast[0]; if (!c) return out;
      c.rag.mesh.traverse(o => { o.frustumCulled = false; });      // (drawn wherever they are: their face is worked out as they're drawn)
      const F = () => c.rag.rig.skin.face;
      // a hit: says their 'hit' line, talks, looks angry
      c.speakT = 0; c.voicePending = false; c.lineMood = null; c.showLine('Oi! Watch it!', 5, 0); const said = c.speakT > 0;      // (the bubble up, as say() does once its voice starts)
      out.saidPlain = said; run(0.4); out.talkJaw = 0; for (let i = 0; i < 30; i++) { RS.sim(1 / 30, 1 / 30); draw(); out.talkJaw = Math.max(out.talkJaw, F().talkJ || 0); }
      c.speakT = 0; c.lineMood = Character0().MOOD.hit; c.talkFace(1.5); out.id = c.id; run(0.6); out.angry = +F().ex[2].toFixed(2); out.smileWhileAngry = +F().ex[0].toFixed(2);
      run(2.2); out.angryAfter = +F().ex[2].toFixed(2); out.talkAfter = +(F().talkJ || 0).toFixed(2);
      c.lineMood = Character0().MOOD.greet; c.talkFace(1.2); run(0.6); out.smile = +F().ex[0].toFixed(2);
      run(2.2);
      // knocked down: a moment's surprise
      c.knockOut('hit'); run(0.3); out.koSurprise = +F().ex[3].toFixed(2); run(3);
      // the biggest any face bone's offset can be (the four moods at full; not `gape` and `full`, an emote's gags: rig.js EXPR): mm
      const k = c.rag.rig.skin; let mx = 0; for (let i = 0; i < k.K * 3 * 4; i++) mx = Math.max(mx, Math.abs(k.ex[i]));
      out.maxOffsetMm = +(mx * 1000).toFixed(1);
      function Character0() { return c.constructor; }
      return out;
    });
    console.log('  ' + JSON.stringify(r));
    C.ok(r.withFaces > 0, 'nobody in the pub has a face that moves');
    C.ok(r.saidPlain, 'the line was not said');
    C.ok(r.talkJaw > 0.05, `their mouth didn't move while they talked (${r.talkJaw})`);
    C.ok(r.angry > 0.3 && r.smileWhileAngry < 0.1, `a hit line didn't look angry (${r.angry}, smile ${r.smileWhileAngry})`);
    C.ok(r.angryAfter < 0.08 && r.talkAfter < 0.05, `the face didn't settle after the line (${r.angryAfter}, talk ${r.talkAfter})`);
    C.ok(r.smile > 0.25, `a greeting didn't smile (${r.smile})`);
    C.ok(r.koSurprise > 0.2, `no surprise when knocked down (${r.koSurprise})`);
    C.ok(r.maxOffsetMm <= 12, `a face bone can move ${r.maxOffsetMm}mm: over the top (at most 12mm)`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
