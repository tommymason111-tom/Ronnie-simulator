// FIRST-TIME SHADER BURST (an iPhone closed the page, once with "WebGL context lost", loading a first Search & Destroy):
// on a first visit (nothing learnt in localStorage, no program cache) the shader warm-up (shaderwarm.js) handed the
// graphics chip every kind of material at once: ~45 programs made in one long task (or all building side by side
// where the browser builds in the background), and S&D's first frames waited on them. Here a first-visit S&D pub load on an
// upright phone, through PLAY and its round start: the programs made in one go stay under a budget, and the warm-up
// still builds everything (snd.test.mjs checks nothing's built in play).
// BURST_MAX=n
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const MAX = +(process.env.BURST_MAX || 16);

export default async function () {
  const C = checker('shaderburst'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // programs made in one go: counted per task (a 0ms timer ticks between tasks; a long task holds it back), plus
    // the ones still building side by side where the browser builds in the background (three's isReady() asks without
    // waiting). From the loading screen's end: the level's own first frame is drawn before that, in every mode
    await p.addInitScript(() => { Error.stackTraceLimit = 40; const M = window.__burst = { max: 0, at: '', side: 0, turn: 0, cur: 0, ct: -1, n: 0 };
      setInterval(() => { M.turn++; const r = window.RS && window.RS.renderer; if (!r) return; let k = 0; M.n = r.info.programs.length;
        for (const q of r.info.programs) { try { if (q.isReady && !q.isReady()) k++; } catch (e) {} } M.side = Math.max(M.side, k); }, 0);
      for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const lk = P.prototype.linkProgram;
        P.prototype.linkProgram = function () { const st = window.__crashStep || ''; if (!/^loading: (squad|place)$|^menu|^$/.test(st)) {
          if (M.ct !== M.turn) { M.ct = M.turn; M.cur = 0; } if (++M.cur > M.max) { M.max = M.cur; M.at = st; M.stk = (new Error().stack || '').split('\n').filter(x => /js\//.test(x)).slice(0, 3).join(' < '); } } return lk.apply(this, arguments); }; } });
    await startGame(p, { place: 'pub', mode: 'snd' }); await sleep(6000);      // (PLAY, the round's start, the warm-ups after it)
    await p.waitForFunction(() => window.__shaderWarm, null, { timeout: 60000 }).catch(() => {});
    const r = await p.evaluate(() => ({ B: window.__burst, mode: RS.director.fullMode, warm: window.__shaderWarm }));
    console.log(`  shaderburst: at most ${r.B.max} programs made in one go ("${r.B.at}"), ${r.B.side} building side by side, ${r.B.n} programs, warm-up ${JSON.stringify(r.warm)}`);
    C.ok(r.mode === 'snd', `not in Search & Destroy: ${r.mode}`);
    C.ok(r.warm && r.warm.programs > 30, `the shader warm-up didn't finish: ${JSON.stringify(r.warm)}`);
    C.ok(r.B.max <= MAX, `${r.B.max} programs made in one go (at "${r.B.at}": ${r.B.stk}): over ${MAX}`);
    C.ok(r.B.side <= MAX, `${r.B.side} programs building side by side: over ${MAX}`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
