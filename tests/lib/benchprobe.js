// BENCH PROBE (tests/bench.mjs adds it to the page before anything else runs): window.__bp
//   long     long tasks [start ms, ms] (over 50 ms on the main thread)
//   ls       the loading screen: [[shown at, gone at], ...] (gone = its 'on' class taken off: the game is what you see)
//   title    when the title's PLAY button was first there, hero when 3D Ronnie was on it
//   frames   each animation frame's time while rec is true; draws / tris the renderer's totals for those frames
//   gl       main-thread time inside WebGL calls, by kind: [calls, ms]. In headless Chromium the calls are handed to the
//            GPU process, so this is the page's side of the cost (the copying and waiting), not the chip's work
(() => {
  if (window.__bp) return;
  const B = window.__bp = { long: [], ls: [], title: 0, hero: 0, frames: [], draws: [], tris: [], rec: false, gl: {} };
  try { performance.setResourceTimingBufferSize(4000); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) B.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  let lsOn = false;
  const look = () => { const ls = document.getElementById('loadscreen'), on = !!(ls && ls.classList.contains('on'));
    if (on && !lsOn) B.ls.push([performance.now(), 0]); else if (!on && lsOn && B.ls.length) B.ls[B.ls.length - 1][1] = performance.now(); lsOn = on;
    if (!B.title && document.querySelector('.playbtn') && window.ronnieMenu) B.title = performance.now();
    if (!B.hero && document.querySelector('.herobox.three')) B.hero = performance.now(); };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  let last = 0; const loop = (t) => { if (B.rec) { if (last) { B.frames.push(t - last); B.draws.push(B.d || 0); B.tris.push(B.t || 0); } B.d = B.t = 0; } last = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  // (the renderer's totals for a frame, every pass of it: hooked once the game has made it)
  B.hook = () => { const R = window.RS && RS.renderer; if (!R || R.__bpHook) return; R.__bpHook = true; const was = R.render; R.render = function (s, c) { const r = was.call(this, s, c); B.d = (B.d || 0) + this.info.render.calls; B.t = (B.t || 0) + this.info.render.triangles; return r; }; };
  const KIND = { compileShader: 'compile', linkProgram: 'compile', getProgramParameter: 'compile', getShaderParameter: 'compile', getProgramInfoLog: 'compile', getUniformLocation: 'compile', getActiveUniform: 'compile', getActiveAttrib: 'compile',
    texImage2D: 'texture', texSubImage2D: 'texture', texStorage2D: 'texture', texImage3D: 'texture', texSubImage3D: 'texture', compressedTexImage2D: 'texture', compressedTexSubImage2D: 'texture', generateMipmap: 'texture',
    bufferData: 'buffer', bufferSubData: 'buffer', drawElements: 'draw', drawArrays: 'draw', drawElementsInstanced: 'draw', drawArraysInstanced: 'draw', drawRangeElements: 'draw', readPixels: 'read', getError: 'read', finish: 'read', clientWaitSync: 'read' };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype;
    for (const k in KIND) { const f = p[k]; if (typeof f !== 'function') continue; const kind = KIND[k];
      p[k] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { const g = B.gl[kind] || (B.gl[kind] = [0, 0]); g[0]++; g[1] += performance.now() - a; } }; } }
})();
