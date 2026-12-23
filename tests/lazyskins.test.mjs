// NOBODY'S SKIN UNPACKED WHILE A PLACE IS BUILT (js/picsin.js; js/ragdoll.js fetchModel, foldSkins), 390x844 with touch, as an iPhone:
//   - everybody's pictures, unpacked from the JPEGs kept with their model, are the same to the last dot as read the old way, and again after being folded away
//   - from the menus with the whole squad here, a place is built with nobody's skin unpacked, in memory or on the chip; and in the game after it too
//   - packed off the page's thread (js/pixpack.js) or on it, the same
//   - after PLAY nobody's pictures are unpacked who was there from the start, and people who aren't in the game never have theirs unpacked at all
import { launch, checker, sleep } from './lib/game.mjs';
import { soloMenus, phonePage } from './lib/memsweep.mjs';
export default async function () {
  const C = checker('lazyskins'), b = await launch();
  const all = (p, fold) => p.evaluate(async (fold) => { const R = await import('./js/ragdoll.js'), Q = await import('./js/squad.js'), P = await import('./js/bodyprep.js'), out = {}; let ms = 0;
    const h = (t) => (t && t.image && t.image.data ? t.image.width + ':' + P.bytesPrint(t.image.data.slice().buffer) : t && t.image ? 'no data' : 'none');
    for (const id of Object.keys(Q.SQUAD)) { const u = Q.squadUrl(id); if (!u || out[u]) continue; const g = await R.fetchModel(u); if (fold) { R.foldSkins(); const t0 = performance.now(); await R.fetchModel(u); ms += performance.now() - t0; }
      out[u] = [h(g.__skin && g.__skin.map), h(g.__normal), g.__skin.map.colorSpace, g.__skin.map.flipY, g.__skin.map.wrapS, g.__skin.map.channel, !!g.__pics].join('|'); }
    return { out, ms: Math.round(ms), PICS: { ...R.PICS } }; }, fold);
  try {
    const got = []; for (const mode of ['old', 'new', 'here', 'folded']) { const p = await phonePage(b, { dsf: 1 }); if (mode === 'here') await p.addInitScript(() => { try { sessionStorage.setItem('rs_pixpack', '0'); } catch (e) {} }); if (mode === 'old') await p.addInitScript(() => { try { sessionStorage.setItem('rs_lazyskins', '0'); } catch (e) {} });
      await p.goto('http://game.local/index.html', { timeout: 60000 }); await p.waitForFunction(() => window.GAME_BUILD && document.querySelector('.playbtn, #lob3, #go'), null, { timeout: 60000 }).catch(() => {}); const r = await all(p, mode === 'folded'); got.push(r); await p.context().close(); }
    const [was, now, here, back] = got, n = Object.keys(was.out).length; C.ok(n >= 14, `only ${n} models`);
    for (const u in was.out) { const w = was.out[u].replace(/\|\w+$/, ''); C.ok(/\d+:/.test(w) && !/no data/.test(w), `${u}: nothing to compare (${w})`); C.ok(now.out[u] === w + '|true', `${u}: its pictures aren't the same: ${was.out[u]} / ${now.out[u]}`); C.ok(here.out[u] === w + '|true', `${u}: not the same with no worker: ${here.out[u]}`); C.ok(back.out[u] === w + '|true', `${u}: not the same once folded away and back: ${back.out[u]}`); }
    console.log(`  lazyskins: ${n} people's pictures the same; back from being folded ${Math.round(back.ms / n)} ms each; of the page's own time: ${(now.PICS.ms / n).toFixed(1)} ms each, ${(here.PICS.ms / n).toFixed(1)} with no worker`); C.ok(now.PICS.away === n, `${now.PICS.away} of ${n} packed off the page's thread`);
    { const p = await phonePage(b, { dsf: 1 });
      await p.addInitScript(() => { window.__at = []; let q = null; const o = (v) => function (k) { __at.push([String(k), window.__out ? window.__out() : null]); return v.apply(this, arguments); }; Object.defineProperty(window, '__ls', { configurable: true, get: () => q, set: (v) => { q = v && o(v); } }); });
      await p.goto('http://game.local/index.html', { timeout: 60000 });
      await p.evaluate(async () => { const R = await import('./js/ragdoll.js'), Q = await import('./js/squad.js'); const us = Object.keys(Q.SQUAD).map(Q.squadUrl).filter(Boolean); await Promise.all(us.map(R.bringModel)); window.__G = await Promise.all(us.map(R.bringModel)); window.__PICS = R.PICS;
        // (__ours: js/ragdoll.js ifLost's own, on every skin for good. Only a renderer's says it's on the chip)
        window.__out = () => __G.filter(g => [g.__skin && g.__skin.map, g.__normal].some(t => t && ((t.image && t.image.data) || (t._listeners && t._listeners.dispose && t._listeners.dispose.some(f => !f.__ours))))).length; });
      for (const [place, mode, most] of [['pub', 'runpub1', 8], ['pub', 'runpub1', 8]]) {
        await p.evaluate(() => { __at.length = 0; }); await soloMenus(p, place, mode);
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'), null, { timeout: 200000 });
        const r = await p.evaluate(() => { const a = __at.find(x => x[0] === 'place'); return { place: a && a[1], steps: __at.map(x => x.join(':')), now: __out(), opened: __PICS.opened, folded: __PICS.folded, who: __PICS.who.splice(0), cast: [...new Set(RS.director.cast.map(c => c.id || 'tommy'))] }; });
        C.ok(r.place === 0, `${place} ${mode}: ${r.place} people's skins unpacked as the place was built (${r.steps.join(' ')})`); C.ok(r.now > 0 && r.now <= most, `${place} ${mode}: ${r.now} people's skins unpacked at PLAY, not only the people in it`);
        await p.evaluate(() => { document.getElementById('play-flat').click(); }); await sleep(5000); const o = await p.evaluate(() => [__PICS.opened, __out(), __PICS.who.join()]);
        C.ok(o[0] === r.opened, `${place} ${mode}: ${o[0] - r.opened} people's pictures unpacked after PLAY (${o[2]})`); console.log(`  lazyskins ${place} ${mode}: ${r.place} unpacked as it was built, ${r.now} at PLAY, ${o[1]} after; ${JSON.stringify(r)}`.slice(0, 700));
        await p.evaluate(() => window.__gameExit('title')); await p.waitForFunction(() => !window.RS, null, { timeout: 60000 }); await sleep(1500); }
      C.ok(!p.errors.length, `page errors: ${p.errors.slice(0, 3).join(' | ')}`); await p.context().close(); }
  } catch (e) { C.ok(false, e.message.slice(0, 500)); } finally { await b.close(); }
  return C.fails;
}
