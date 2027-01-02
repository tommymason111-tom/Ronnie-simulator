// KICK ABOUT'S CLOSE-UP OUTSIDE (js/levels/outside.js) AGAINST THE GAME'S TIDYING UP (js/memory.js). Its cars share their shape with the ground's own, whose numbers are let go of once they're on the
// chip: anything that frees it takes it from both, and the picture stops dead (1 January 2027: as the opening came on, and as it ended). So: the ground tidied as the game does, then the close-up
// made, put away, tidied, brought out, tidied, got rid of, tidied, with a picture drawn after each, and the ground at the end the same as at the start. And how long making it holds the page. No game, one page
import { launch, checker } from './lib/game.mjs'; import { cagePage } from './cage.test.mjs';
export default async function () {
  const C = checker('outkeep'), b = await launch();
  try {
    const p = await cagePage(b), r = await p.evaluate(async () => {
      await up(); const M = await import('/js/memory.js'), out = { bad: [], tris: [] }, all = () => { const l = []; scene.traverse(o => { if (o.isMesh) l.push(o); }); return l; }, tidy = () => { M.releaseLevelGeometry(all(), 1e4); M.sweep(scene); };
      const pic = (k) => { try { look([88, 2.75, 74, 78, 1, 63, 'golden', 57]); const gl = R.getContext(); while (gl.getError()); R.info.reset(); R.render(scene, cam); const e = gl.getError(); if (e) out.bad.push(k + ': GL ' + e); out.tris.push(R.info.render.triangles); } catch (e) { out.bad.push(k + ': ' + e.message); } };
      pic('start'); tidy(); pic('tidied'); tidy(); pic('ground'); const long = []; let last = performance.now(), on = true; const ch = new MessageChannel(); ch.port1.onmessage = () => { const n = performance.now(); long.push([Math.round(n - last), Math.round(n - t0)]); last = n; if (on) ch.port2.postMessage(0); }; const t0 = performance.now(); ch.port2.postMessage(0);
      await nearly(false); on = false; out.long = long.sort((a, b) => b[0] - a[0]).slice(0, 5); out.all = Math.round(performance.now() - t0);
      pic('made'); tidy(); pic('put away, tidied'); near.show(true); pic('out'); tidy(); pic('out, tidied'); tidy(); pic('out, again'); near.show(false); tidy(); pic('away'); near.dispose(); tidy(); pic('gone'); return out; });
    console.log(`  triangles ${r.tris.join(', ')}; making it ${r.all} ms, the page held longest ${r.long.map(([a, t]) => `${a} (at ${t})`).join(', ')}`);
    C.ok(!r.bad.length, r.bad.join('; ')); C.ok(r.tris.length === 10 && r.tris[5] > r.tris[2] && r.tris[9] === r.tris[2], `the ground isn't what it was: ${r.tris}`); C.ok(!p.errors.length, p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
