// STALLS (added to a page before anything else runs, playstart / bitehitch / sndstart tests): window.__st
//   long   what held the page up for over 50 ms: [start ms, ms]
//   taps   each tap or click: [when the finger lifted, when the page heard it, when the next frame was done]
// The draw calls themselves are left out (everything round them is done): what's measured is the page's own work, not the
// test machine's software graphics. And no requestIdleCallback, as on an iPhone.
(() => {
  if (window.__st) return; const T = window.__st = { long: [], taps: [] }, raf = window.requestAnimationFrame.bind(window);
  delete window.requestIdleCallback; delete window.cancelIdleCallback;
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) T.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  addEventListener('click', (e) => { const t = [e.timeStamp, performance.now(), 0]; T.taps.push(t); raf(() => { const c = new MessageChannel(); c.port1.onmessage = () => { t[2] = performance.now(); }; c.port2.postMessage(0); }); }, true);
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) if (P.prototype[k]) P.prototype[k] = function () {}; }
  // (the stalls between two moments, longest first)
  T.between = (a, b) => T.long.filter(l => l[0] + l[1] >= a && l[0] < b).sort((x, y) => y[1] - x[1]);
})();
