// BEN'S ATTACK IN INK (js/inkfilm.js): on a phone held upright, Ben's Turkey film is its own comic-ink page over the
// game. While it plays only PAUSE, CHAT and MIC are on the screen (nothing else: no buttons, no HUD, no eat meter),
// they don't overlap, nothing pops up over it (a banner, a line in a bubble: they wait), and when it's over everything
// comes back exactly as it was, and what waited shows.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('inkfilm'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'everyone' });
    await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); RS.sim(1, 1 / 30);
      const n = RS.net; n.send = () => {}; n.update = () => {}; n.ws = { readyState: 1, send() {}, close() {} };      // (as in a room: CHAT and VOICE show up in the corner too)
      RS.sim(0.2, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); RS.sim(1 / 30, 1 / 30);
      const KEEP = ['menu-btn', 'chat-btn', 'vc-bar', 'ink-film'];
      // what's showing on the screen: every element with a box, seen, not inside one of the kept ones
      const shown = (talk = true) => { const out = [];
        for (const e of document.querySelectorAll('body *')) { if (e.closest('#' + KEEP.join(',#')) || (!talk && e.closest('#ron-cap,#atk-arrow,#rs-bubbles'))) continue; const cs = getComputedStyle(e); if (cs.visibility !== 'visible' || cs.display === 'none' || +cs.opacity < 0.05) continue;
          let o = e, hid = false; for (; o; o = o.parentElement) { const c2 = getComputedStyle(o); if (c2.display === 'none' || +c2.opacity < 0.05) { hid = true; break; } } if (hid) continue;
          const q = e.getBoundingClientRect(); if (q.width < 3 || q.height < 3 || q.right < 0 || q.bottom < 0 || q.left > innerWidth || q.top > innerHeight) continue;
          if (e.tagName === 'CANVAS' && e.parentElement && e.parentElement.id === 'app' && !e.classList.contains('eatmeter')) continue;      // (the game itself, under the film)
          if (e.children.length && [...e.children].some(c => c.getBoundingClientRect().width > 2)) continue;      // (leaves only)
          out.push((e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')); }
        return out.sort(); };
      const rect = (id) => { const e = document.getElementById(id); if (!e) return null; const q = e.getBoundingClientRect(); return q.width > 2 ? [q.left, q.top, q.right, q.bottom] : null; };
      const before = shown(false), wrist0 = RS.player.wrist.visible;
      const D = RS.director, fx = D.g.fx, ben = RS.cast.find(c => c.id === 'ben');
      for (const o of RS.cast) if (o.state === 'act') o.state = 'idle';
      D.pending = null; D.launch({ c: ben, attack: { key: 'turkey' } });
      let t = 0; while (!fx.inkFilm && t < 30) { RS.sim(0.1, 1 / 30); t += 0.1; }
      if (!fx.inkFilm) return { never: true };
      RS.sim(1.5, 1 / 30);
      // things that would pop up now: a banner, an important line from someone
      D.g.showBanner('TEST BANNER', 'WAITS');
      const talker = RS.cast.find(c => c.id !== 'ben' && c.rag && c.rag.mesh); let said = null; if (talker) said = talker.say('THIS WAITS FOR THE FILM', 5);
      RS.sim(0.5, 1 / 30); const waiting = (globalThis.RS_ATKWAIT || []).length;
      const during = shown(), notes = RS.notes().filter(n => n.k === 'banner' || /^speech/.test(n.k) || n.k === 'attack card'), keep = ['menu-btn', 'chat-btn', 'vc-bar'].map(rect).filter(Boolean);
      const film = document.getElementById('ink-film'), fz = film && getComputedStyle(film).zIndex;
      let overlap = 0; for (let i = 0; i < keep.length; i++) for (let j = i + 1; j < keep.length; j++) { const a = keep[i], c = keep[j]; if (a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]) overlap++; }
      const dur = fx.cut.dur; while (fx.inkFilm && t < 60) { RS.sim(0.1, 1 / 30); t += 0.1; }
      const bannerNow = RS.notes().some(n => n.k === 'banner');      // (the banner that waited: up as the film ends)
      RS.sim(3, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); RS.sim(1 / 30, 1 / 30); for (let k = 0; k < 40 && document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity); k++) await new Promise(r => setTimeout(r, 100));      // (the buttons fade back in: a real-time CSS pop, waited out)
      const after = shown(false),      // (Ronnie's spoken caption and the arrow to the next attacker come and go as the game goes on: not left behind by the film)
      notesAfter = RS.notes().map(n => n.k), bubbleAfter = talker && talker.bubble && talker.bubble.visible;
      return { before, during, after, notes: notes.map(n => n.k), keep: keep.length, overlap, fz, wrist0, wrist1: RS.player.wrist.visible, inkClass: document.body.classList.contains('atk-scene'), filmLeft: !!document.getElementById('ink-film'),
        bannerAfter: bannerNow, notesAfter, waiting, said, bubbleAfter, dur };
    });
    if (r.never) { C.ok(false, 'Ben\'s ink film never started'); return C.fails; }
    console.log(`  during: ${JSON.stringify(r.during)} (kept ${r.keep}); notes ${JSON.stringify(r.notes)}; after: banner ${r.bannerAfter}, bubble ${r.bubbleAfter}, waited ${r.waiting} ${JSON.stringify(r.notesAfter)}`);
    C.ok(r.during.length === 0, `something besides PAUSE/CHAT/MIC showed over the ink film: ${r.during.slice(0, 8).join(', ')}`);
    C.ok(r.keep === 3, `PAUSE, CHAT and MIC didn't all stay on the screen (${r.keep})`);
    C.ok(r.overlap === 0, 'PAUSE, CHAT and MIC overlap each other');
    C.ok(r.notes.length === 0, `a notification showed over the ink film: ${r.notes.join(', ')}`);
    C.ok(r.bannerAfter, 'the banner that waited for the film never showed afterwards');
    C.ok(r.wrist0 && r.wrist1, 'the eat meter didn\'t come back after the film');
    C.ok(!r.inkClass && !r.filmLeft, 'the ink film left itself behind');
    C.ok(JSON.stringify(r.before) === JSON.stringify(r.after), `the screen isn't as it was after the film:\n    before ${JSON.stringify(r.before)}\n    after  ${JSON.stringify(r.after)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
