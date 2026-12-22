// BENCH PROBE (tests/bench.mjs adds it to the page before anything else runs): window.__bp
//   long     long tasks [start ms, ms] (over 50 ms on the main thread)
//   ls       the loading screen: [[shown at, gone at], ...] (gone = its 'on' class taken off: the game is what you see)
//   title    when the title's PLAY button was first there, hero when 3D Ronnie was on it
//   frames   each animation frame's time while rec is true; draws / tris everything drawn in those frames (every pass),
//            sdraws / stris the shadows' part of it, rend the time spent inside renderer.render (ms, the page's side)
//   nodraw   true: the draw calls themselves are left out (everything else is done): frames show the page's own cost, not
//            the software graphics' (tests/bench.mjs walks twice, once each way)
//   chars    [when, how many people are in the level], each time it changes
//   gl       main-thread time inside WebGL calls, by kind: [calls, ms]. In headless Chromium the calls are handed to the
//            GPU process, so this is the page's side of the cost (the copying and waiting), not the chip's work
(() => {
  if (window.__bp) return;
  const B = window.__bp = { long: [], ls: [], title: 0, hero: 0, frames: [], draws: [], tris: [], sdraws: [], stris: [], rend: [], busy: [], nodraw: !!window.__bpNoDraw, chars: [], rec: false, gl: {} };
  try { performance.setResourceTimingBufferSize(4000); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) B.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  let lsOn = false;
  const look = () => { const ls = document.getElementById('loadscreen'), on = !!(ls && ls.classList.contains('on'));
    if (on && !lsOn) B.ls.push([performance.now(), 0]); else if (!on && lsOn && B.ls.length) B.ls[B.ls.length - 1][1] = performance.now(); lsOn = on;
    if (!B.title && document.querySelector('.playbtn') && window.ronnieMenu) B.title = performance.now();
    if (!B.hero && document.querySelector('.herobox.three')) B.hero = performance.now(); };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  const raf = window.requestAnimationFrame.bind(window);      // (the browser's own: js/lifetime.js, loaded later, stops a game's frames when it ends, and took these for the game's)
  let last = 0, nc = 0; const loop = (t) => { if (B.rec) { if (last) { B.frames.push(t - last); B.draws.push(B.d || 0); B.tris.push(Math.round(B.t || 0)); B.sdraws.push(B.s || 0); B.stris.push(Math.round(B.st || 0)); B.rend.push(B.rms || 0); } B.d = B.t = B.s = B.st = B.rms = 0; } try { const h = window.RS && RS.bodySpace && RS.bodySpace.chars(), n = h ? h.size ?? h.length : 0; if (n !== nc) { nc = n; B.chars.push([performance.now(), n]); } } catch (e) {} if (B.rec && !at) { at = t; mc.port2.postMessage(0); } last = t; raf(loop); };
  // (busy: from the frame's start until the browser takes its next task: the page's own work for that frame)
  let at = 0; const mc = new MessageChannel(); mc.port1.onmessage = () => { if (at && B.rec) B.busy.push(performance.now() - at); at = 0; };
  raf(loop);
  // (the renderer's totals for a frame, every pass of it: hooked once the game has made it)
  // (three.js's own count starts again after the shadows are drawn, so it leaves them out: counted here draw by draw)
  B.hook = () => { const R = window.RS && RS.renderer; if (!R || R.__bpHook) return; R.__bpHook = true; const was = R.render, up = R.info.update, sm = R.shadowMap, sh = sm.render; let shadow = false, deep = 0;
    R.info.update = function (n, mode, k) { B.d = (B.d || 0) + 1; if (shadow) B.s = (B.s || 0) + 1; if (mode === 4) { B.t = (B.t || 0) + k * n / 3; if (shadow) B.st = (B.st || 0) + k * n / 3; } return up.call(this, n, mode, k); };
    sm.render = function () { shadow = true; try { return sh.apply(this, arguments); } finally { shadow = false; } };
    R.render = function (s, c) { const a = performance.now(); deep++; try { return was.call(this, s, c); } finally { if (!--deep) B.rms = (B.rms || 0) + performance.now() - a; } }; };
  const KIND = { compileShader: 'compile', linkProgram: 'compile', getProgramParameter: 'compile', getShaderParameter: 'compile', getProgramInfoLog: 'compile', getUniformLocation: 'compile', getActiveUniform: 'compile', getActiveAttrib: 'compile',
    texImage2D: 'texture', texSubImage2D: 'texture', texStorage2D: 'texture', texImage3D: 'texture', texSubImage3D: 'texture', compressedTexImage2D: 'texture', compressedTexSubImage2D: 'texture', generateMipmap: 'texture',
    bufferData: 'buffer', bufferSubData: 'buffer', drawElements: 'draw', drawArrays: 'draw', drawElementsInstanced: 'draw', drawArraysInstanced: 'draw', drawRangeElements: 'draw', readPixels: 'read', getError: 'read', finish: 'read', clientWaitSync: 'read' };
  for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!P) continue; const p = P.prototype;
    for (const k in KIND) { const f = p[k]; if (typeof f !== 'function') continue; const kind = KIND[k];
      p[k] = function () { if (kind === 'draw' && B.nodraw) return; const a = performance.now(); try { return f.apply(this, arguments); } finally { const g = B.gl[kind] || (B.gl[kind] = [0, 0]); g[0]++; g[1] += performance.now() - a; } }; } }
})();
