// WHAT A FRAME COSTS ON THIS MACHINE, stage by stage (2026-12-23): GitHub's machines drew one far slower than the same code did here, and a time
// limit that's gone by can't say why. watchFrames(page) before the page opens, then frameCost(page, 'stage') prints what's gone by since the last one:
// frames and how long each took, the page's own work in them (the rest is the drawing), work between frames, what was drawn and at what size, which
// quality it's settled on, pictures sent and shaders built, the back room's jobs, memory. Works on a game without a back room too.
export async function watchFrames(p) {
  await p.addInitScript(() => {
    const F = window.__cost = { at: [], js: 0, long: 0, longest: 0, n: 0, draws: 0, tris: 0, pix: 0, prog: 0, t0: performance.now() }, raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); try { f(t); } finally { F.js += performance.now() - a; } });
    const l = (t) => { raf(l); F.at.push(t); }; raf(l);
    try { new PerformanceObserver((L) => { for (const e of L.getEntries()) { F.n++; F.long += e.duration; F.longest = Math.max(F.longest, e.duration); } }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
    const G = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype; if (!G) return;
    const on = (k, f) => { const w = G[k]; if (w) G[k] = function (...a) { f(a); return w.apply(this, a); }; };
    on('drawElements', a => { F.draws++; F.tris += a[1] / 3; }); on('drawArrays', a => { F.draws++; F.tris += a[2] / 3; }); on('drawElementsInstanced', a => { F.draws++; F.tris += a[1] / 3 * a[4]; }); on('drawArraysInstanced', a => { F.draws++; F.tris += a[2] / 3 * a[3]; });
    for (const k of ['texImage2D', 'texSubImage2D', 'compressedTexSubImage2D', 'compressedTexImage2D', 'texSubImage3D']) on(k, () => { F.pix++; });
    on('linkProgram', () => { F.prog++; });
  });
}
export async function frameCost(p, what) {
  const r = await p.evaluate(async () => {
    const F = window.__cost, now = performance.now(), d = F.at.slice(1).map((t, i) => t - F.at[i]).sort((a, b) => a - b), n = d.length || 1, R = window.RS && RS.renderer, c = R && R.domElement, i = R && R.info, m = performance.memory, o = {};
    Object.assign(o, { s: +((now - F.t0) / 1000).toFixed(1), frames: F.at.length, mid: Math.round(d[d.length >> 1] || 0), worst: Math.round(d[d.length - 1] || 0), ownWork: Math.round(F.js / n), longTasks: [F.n, Math.round(F.long), Math.round(F.longest)], draws: Math.round(F.draws / n), ktris: Math.round(F.tris / n / 1000), pictures: F.pix, shaders: F.prog,
      size: c ? c.width + 'x' + c.height : '', ratio: R ? +R.getPixelRatio().toFixed(2) : 0, tex: i ? i.memory.textures : 0, geo: i ? i.memory.geometries : 0, heapMB: m ? Math.round(m.usedJSHeapSize / 1e6) : 0, cores: navigator.hardwareConcurrency });
    try { const q = (await import('./js/quality.js')).quality; o.quality = q.tier + ', built ' + q.buildTier; } catch (e) {}
    try { const b = (await import('./js/backroom.js')).backStats; o.back = [b.jobs, Math.round(b.ms), b.failed]; } catch (e) {}
    Object.assign(F, { at: [], js: 0, long: 0, longest: 0, n: 0, draws: 0, tris: 0, pix: 0, prog: 0, t0: performance.now() }); return o; }).catch((e) => ({ failed: String(e.message).split('\n')[0] }));
  console.log(`  frames, ${what}: ${JSON.stringify(r)}`); return r;
}
