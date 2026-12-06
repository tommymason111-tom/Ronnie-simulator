// RECORDED RELOADS AND THE SOUND CACHE (js/audio.js sfx opts, js/sndguns.js startReload).
//   - every gun's recorded reload that is SHORTER than the reload ends with the reload (started late), at normal speed and
//     with FAST HANDS (twice as fast); one that is longer is just played (never cut), and a shell-by-shell gun's isn't moved
//   - the decoded recordings stay under a cap: fetch every recording one by one (no groups) and the total stays near it;
//     an evicted sound still plays (synthesised) and comes back when it's played again
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('sfxreload'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    await p.click('#play-flat').catch(() => {});
    const r = await p.evaluate(async () => {
      RS.renderer.setAnimationLoop(null); const A = await import('./js/audio.js'), { GUNS } = await import('./js/sndkit.js'), wait = (ms) => new Promise(r => setTimeout(r, ms)), o = { guns: [] };
      A.initAudio(); await A.audioCtx().resume(); A.loadSfx('guns'); for (let i = 0; i < 200 && !GUNS.every(G => A.sfxReady('sd_rl_' + G.id)); i++) await wait(100);
      for (const G of GUNS) for (const mul of [1, 0.5]) {
        const T = G.reload * mul, node = A.sfx('sd_reload', null, 0.01, 'sd_rl_' + G.id, { rate: 1 / mul, endIn: G.rtype === 'shell' ? 0 : T }); if (!node || !node.buffer) { o.guns.push({ id: G.id, none: 1 }); continue; }
        const len = node.buffer.duration / node.playbackRate.value; o.guns.push({ id: G.id, mul, rtype: G.rtype, T, delay: node.startDelay, len, end: node.startDelay + len, raw: node.buffer.duration }); node.stop(); await wait(60);
      }
      // the cache: every recording asked for one at a time
      const man = await (await fetch('./assets/sfx/manifest.json')).json(), ids = Object.keys(man).filter(id => man[id].grp !== 'eat');
      A.loadSfx(...ids); let last = -1; for (let i = 0; i < 600; i++) { await wait(200); const n = A.sfxCount(); if (n.clips === last && i > 20) break; last = n.clips; }
      await wait(1500); o.cache = A.sfxCount(); o.ids = ids.length;
      await wait(11500); o.later = A.sfxCount();      // (once the burst's 10s are up: back under the cap, without another load)
      const gone = ids.find(id => !A.sfxReady(id) && man[id].grp !== 'guns'); o.gone = gone || null;
      if (gone) { window.__sfxLog = []; window.__smpLog = []; A.sfx(gone.replace(/^(.*)$/, '$1'), null, 0.01, gone); o.goneLog = [window.__sfxLog.slice(), window.__smpLog.slice()]; for (let i = 0; i < 100 && !A.sfxReady(gone); i++) await wait(100); o.back = A.sfxReady(gone); }
      return o; });
    const sh = r.guns.filter(g => !g.none);
    C.ok(sh.length >= 20, `only ${sh.length} reload recordings played`);
    for (const g of sh) {
      if (g.rtype === 'shell') { C.ok(g.delay === 0, `${g.id}: a shell-by-shell gun's clip was moved (${g.delay})`); continue; }
      if (g.raw / (1 / g.mul) < g.T - 0.05) C.ok(Math.abs(g.end - g.T) < 0.12, `${g.id} x${g.mul}: its reload (${g.T.toFixed(2)}s) ends ${(g.T - g.end).toFixed(2)}s after its recording (starts ${g.delay.toFixed(2)}, ${g.len.toFixed(2)}s long)`);
      else C.ok(g.delay === 0, `${g.id} x${g.mul}: a recording longer than the reload was delayed ${g.delay}`);
    }
    console.log(`  reloads: ${sh.filter(g => g.mul === 1 && g.rtype !== 'shell').map(g => `${g.id} ${g.len.toFixed(1)}s@${g.delay.toFixed(1)}/${g.T.toFixed(1)}`).join(' ')}; cache ${(r.cache.bytes / 1048576).toFixed(0)}MB of cap ${(r.cache.cap / 1048576).toFixed(0)}MB, ${r.cache.clips}/${r.ids} clips kept, ${(r.later.bytes / 1048576).toFixed(0)}MB after the 10s`);
    C.ok(r.cache.bytes < r.cache.cap * 1.15, `decoded recordings grew past the cap: ${(r.cache.bytes / 1048576).toFixed(1)}MB (cap ${(r.cache.cap / 1048576).toFixed(0)}MB)`);
    C.ok(r.later.bytes <= r.later.cap, `decoded recordings stayed over the cap once the burst was over: ${(r.later.bytes / 1048576).toFixed(1)}MB (cap ${(r.later.cap / 1048576).toFixed(0)}MB)`);
    C.ok(r.gone && r.back, `nothing was evicted, or an evicted sound never came back (${r.gone}, back ${r.back}, ${JSON.stringify(r.goneLog)})`);
    C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`);
    await p.close();
  } finally { await b.close(); }
  return C.fails;
}
