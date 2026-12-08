// ROUND TO ROUND WITHOUT A FREEZE (Search & Destroy, solo with bots, a phone held upright, the pub): three rounds played
// to the end (the losing side all go down, you too, drops on the floor; every other round the bomb goes off), then the
// next round's start. At each new round:
//   - the frame it starts on takes under 250ms (it was up to ~290ms here, a few seconds on a phone)
//   - the shop opening draws no gun pictures again (each card's picture is kept: twelve new canvases and every triangle
//     of every gun drawn again, every round, was most of the freeze)
//   - laying the pick-ups finds no paths (the routes and what can be walked to are worked out once a map)
//   - no shader is built (drawn with the round's camera), and the background warm-up waits through it
// Then, with that warm-up done, four more rounds add no textures (a slow creep round to round was it finishing)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('roundhitch'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await startGame(p, { place: 'pub', mode: 'snd' });
    await p.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; for (let i = 0; i < 90 && s.phase !== 'buy'; i++) RS.sim(1 / 30);
      const nav = RS.room.nav, path = nav.path.bind(nav); window.__paths = 0; nav.path = (...a) => { window.__paths++; return path(...a); };
      const gc = HTMLCanvasElement.prototype.getContext; window.__ctx = 0; HTMLCanvasElement.prototype.getContext = function (...a) { if (window.__inShop) window.__ctx++; return gc.apply(this, a); };
      const op = s.openPicker; s.openPicker = function () { window.__inShop = true; try { return op.call(this); } finally { window.__inShop = false; } };
      const lp = s.hostLayPicks; s.hostLayPicks = function () { const n = window.__paths; try { return lp.call(this); } finally { window.__lpPaths = window.__paths - n; } };
      window.__draw = () => RS.renderer.render(RS.scene, (s.viewCam && s.viewCam()) || RS.player.camera);
      window.__step = (n) => { let w = 0; for (let i = 0; i < n; i++) { const t = performance.now(); RS.sim(1 / 30); w = Math.max(w, performance.now() - t); } return Math.round(w); };
      window.__step(20); window.__draw(); });
    const rounds = [];
    for (let r = 0; r < 4; r++) {
      const o = await p.evaluate((r) => { const s = RS.director.snd;
        s.H.ends = s.clock; window.__step(20); window.__draw();      // (the round goes live)
        const lose = s.att === 'R' ? 'B' : 'R', win = [...s.F.values()].find(f => f.team !== lose), ids = [...s.F.values()].filter(f => f.team === lose && f.alive).map(f => f.id);
        if (s.mine() && s.mine().alive && s.mine().team !== lose && ids.length) { s.hostKill(s.me, ids[0], false, '', null, 0); window.__step(3); }
        if (r % 2) { s.hostBomb({ st: 'planted', id: win.id, p: [s.M.A[0], s.M.A[1]], s: 'A', left: 1 }); s.H.bombEnds = s.clock; }
        else for (const id of ids) { s.hostKill(id, win.id, false, '', null, 0); window.__step(2); }
        window.__step(20); window.__draw(); const ended = s.phase;
        const p0 = RS.renderer.info.programs.length, wm0 = RS.emoteStats.warmMs, busy = !RS.emoteStats.ready; window.__ctx = 0; window.__lpPaths = -1;
        s.H.nextAt = s.clock; const t = performance.now(); RS.sim(1 / 30); const ms = Math.round(performance.now() - t);
        window.__step(5); window.__draw(); window.__step(2); window.__draw();
        return { ended, phase: s.phase, round: s.round, ms, ctx: window.__ctx, paths: window.__lpPaths, progs: RS.renderer.info.programs.length - p0, open: !!s.pickOpen, cards: document.querySelectorAll('#sd-pick .card canvas').length,
          warm: +(RS.emoteStats.warmMs - wm0).toFixed(3), busy };
      }, r);
      rounds.push(o);
    }
    // (round 1's start is the first time round: from then on it's all kept)
    for (const [i, o] of rounds.entries()) {
      const tag = `round ${o.round}`;
      C.ok(o.ended === 'post' && o.phase === 'buy' && o.open && o.cards === 13, `${tag}: the round didn't end, or the next didn't start with the shop open (13 guns): ${JSON.stringify(o)}`);
      C.ok(o.ms < 250, `${tag}: the frame the round started on took ${o.ms}ms`);
      // (the background warm-up (emotes.js: everyone's emote clothes, each one's shaders built as it's finished) waits through
      // the round's end and the next one's first second (snd.js warmHeld): the odd shader built here was its)
      C.ok(o.warm === 0, `${tag}: the background warm-up ran through the round change (${o.warm}ms${o.busy ? ', with clothes still to make' : ''})`);
      if (i === 0) continue;
      C.ok(o.ctx === 0, `${tag}: the shop drew its gun pictures again (${o.ctx} new canvases)`);
      C.ok(o.paths === 0, `${tag}: laying the pick-ups looked for ${o.paths} paths`);
      C.ok(o.progs === 0, `${tag}: ${o.progs} shader(s) built at the round change`);
    }
    // the pictures kept are the right ones: every card has its own gun drawn on it (not blank)
    const art = await p.evaluate(() => [...document.querySelectorAll('#sd-pick .card')].map(c => { const cv = c.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return [c.dataset.g, n]; }));
    C.ok(art.length === 13 && art.every(([, n]) => n > 500), `the shop's cards lost their gun pictures: ${JSON.stringify(art)}`);
    // TEXTURES DON'T CREEP FROM ROUND TO ROUND (solo S&D's count went up about one every two rounds: that was the background
    // warm-up making everyone's emote clothes, a few dozen pictures in all and then done, not a leak). With it done, rounds add none.
    // (Each damage number popping up is a picture too, but only the last 48 are kept (fx.js wordTex): with that store already
    // full of ones on the graphics card, as in any game a while in, a new one takes an old one's place)
    const mem = await p.evaluate(async () => { const s = RS.director.snd, R = RS.renderer, E = await import('./js/emotes.js');
      for (let i = 0; i < 4000 && E.warmEmotes(50); i++);
      const W = s.g.words; for (let i = 0; i < 54; i++) { W.show('w' + i, RS.player.head.clone(), '#fff', 0.14, 0.8); R.initTexture(W.live[W.live.length - 1].s.material.map); }
      const round = () => { s.H.sc = { R: 0, B: 0 }; s.H.ends = s.clock; window.__step(15); s.hostEnd(s.att, 'wiped'); window.__step(15); s.H.nextAt = s.clock; window.__step(27);
        window.__draw(); if (s.pickOpen) s.shopDraw(R, false); };
      round(); const t0 = R.info.memory.textures, g0 = R.info.memory.geometries, r0 = s.round;
      for (let i = 0; i < 4; i++) round();
      return { t0, t1: R.info.memory.textures, g0, g1: R.info.memory.geometries, rounds: s.round - r0, phase: s.phase, ready: RS.emoteStats.ready }; });
    C.ok(mem.ready && mem.rounds === 4 && mem.t1 <= mem.t0, `the texture count went up round to round with nothing left to make: ${JSON.stringify(mem)}`);
    C.ok(!errs.length, `page errors: ${errs.slice(0, 3).join(' | ')}`);
    console.log('  roundhitch:', JSON.stringify(rounds.map(o => [o.round, o.ms, o.ctx, o.paths, o.progs, o.warm, o.busy ? 'warming' : 'warm'])), `textures ${mem.t0} → ${mem.t1}, shapes ${mem.g0} → ${mem.g1} over ${mem.rounds} more rounds`);
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 400)); }
  finally { await b.close(); }
  return C.fails;
}
